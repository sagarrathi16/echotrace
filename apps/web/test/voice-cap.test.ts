import type { SonificationCue } from '@echotrace/core';
import { diffTraces, HUNT1_RUN_A_SOURCE, HUNT1_RUN_B_SOURCE, scheduleDiffPlayback, sonifyAnalysis } from '@echotrace/core';
import fc from 'fast-check';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { run } from '../../../packages/core/test/helpers';
import type { LiveVoice, VoiceRequest } from '../src/audio/webaudio-engine';
import {
  AudioEngine,
  buildGraph,
  MAX_VOICES,
  planVoices,
  scheduleCues,
  VOICE_TAIL_S,
  VoiceLedger,
  voicePriority,
} from '../src/audio/webaudio-engine';

// ---------------------------------------------------------------------------
// Independent concurrency oracle (does not share code with the planner).
// Intervals are half-open [start, end).
// ---------------------------------------------------------------------------
function peakConcurrency(intervals: ReadonlyArray<{ start: number; end: number }>): number {
  const events: Array<[number, number]> = [];
  for (const i of intervals) {
    events.push([i.start, 1], [i.end, -1]);
  }
  // At equal times, process ends (-1) before starts (+1) so touching voices do not overlap.
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let peak = 0;
  for (const [, d] of events) {
    cur += d;
    if (cur > peak) peak = cur;
  }
  return peak;
}

const req = (start: number, durationS = 0.1, priority = 0): VoiceRequest => ({ start, durationS, priority });
const endOf = (r: VoiceRequest): number => r.start + r.durationS + VOICE_TAIL_S;

describe('planVoices (pure)', () => {
  it('caps the cap at 3', () => {
    expect(MAX_VOICES).toBe(3);
  });

  it('five simultaneous pulses keep at most three', () => {
    const rs = [0, 0, 0, 0, 0].map((s) => req(s));
    const plan = planVoices(rs);
    expect(plan.accepted.filter(Boolean)).toHaveLength(3);
    // Ties keep the voice that was asked for first.
    expect(plan.accepted).toEqual([true, true, true, false, false]);
    expect(plan.peak).toBe(3);
  });

  it('a sawtooth evicts a sine that is already playing', () => {
    const rs = [req(0, 0.2, 0), req(0, 0.2, 0), req(0, 0.2, 0), req(0.05, 0.2, 1)];
    const plan = planVoices(rs);
    expect(plan.accepted[3]).toBe(true);
    expect(plan.accepted.filter(Boolean)).toHaveLength(3);
    // The sine that came last loses; the first two stay.
    expect(plan.accepted.slice(0, 3)).toEqual([true, true, false]);
  });

  it('a halt chime is never dropped in favour of lower-priority voices', () => {
    const rs = [req(0, 0.3, 1), req(0, 0.3, 1), req(0, 0.3, 1), req(0.1, 0.3, 2)];
    const plan = planVoices(rs);
    expect(plan.accepted[3]).toBe(true);
    expect(plan.accepted.filter(Boolean)).toHaveLength(3);
  });

  it('equal priority: the voice already playing wins over a later one', () => {
    const rs = [req(0), req(0), req(0), req(0.01)];
    const plan = planVoices(rs);
    expect(plan.accepted).toEqual([true, true, true, false]);
  });

  it('same-instant starts resolve deterministically by request order', () => {
    const rs = [req(0.5, 0.1, 0), req(0.5, 0.1, 1), req(0.5, 0.1, 0), req(0.5, 0.1, 1), req(0.5, 0.1, 0)];
    const a = planVoices(rs);
    const b = planVoices(rs);
    expect(a).toEqual(b);
    // Both priority-1 voices first, then the earliest priority-0 request.
    expect(a.accepted).toEqual([true, true, false, true, false]);
  });

  it('voices that only touch (end == next start) do not count as overlapping', () => {
    const first = req(0, 0.1);
    const touching = req(endOf(first), 0.1);
    const plan = planVoices([first, first, first, touching]);
    expect(plan.accepted).toEqual([true, true, true, true]);
    expect(plan.peak).toBe(3);
  });

  it('live voices already on the ledger take up slots', () => {
    const live: LiveVoice[] = [
      { start: 0, end: 1 },
      { start: 0, end: 1 },
      { start: 0, end: 1 },
    ];
    expect(planVoices([req(0.2)], live).accepted).toEqual([false]);
    expect(planVoices([req(1.0)], live).accepted).toEqual([true]);
  });

  it('does not let a later-starting live voice push the total over the cap', () => {
    const live: LiveVoice[] = [
      { start: 0.5, end: 1.5 },
      { start: 0.5, end: 1.5 },
      { start: 0.5, end: 1.5 },
    ];
    // This request would run 0.0 .. 0.62 and collide with all three live voices.
    expect(planVoices([req(0, 0.6)], live).accepted).toEqual([false]);
    // This one ends before they start.
    expect(planVoices([req(0, 0.3)], live).accepted).toEqual([true]);
  });

  it('voicePriority ranks halt chime > sawtooth > everything else', () => {
    const base = { isHaltChime: false, timbre: 'sine' } as SonificationCue;
    expect(voicePriority({ ...base, isHaltChime: true })).toBeGreaterThan(voicePriority({ ...base, timbre: 'sawtooth' }));
    expect(voicePriority({ ...base, timbre: 'sawtooth' })).toBeGreaterThan(voicePriority(base));
    expect(voicePriority({ ...base, timbre: 'triangle' })).toBe(voicePriority(base));
  });

  it('property: never more than 3 concurrent voices, and the plan is deterministic', () => {
    const voice = fc.record({
      start: fc.integer({ min: 0, max: 400 }).map((n) => n / 100),
      durationS: fc.integer({ min: 5, max: 200 }).map((n) => n / 1000),
      priority: fc.integer({ min: 0, max: 2 }),
    });
    const liveVoice = fc
      .record({ start: fc.integer({ min: 0, max: 400 }).map((n) => n / 100), len: fc.integer({ min: 1, max: 100 }).map((n) => n / 100) })
      .map(({ start, len }) => ({ start, end: start + len }));
    fc.assert(
      fc.property(fc.array(voice, { maxLength: 60 }), fc.array(liveVoice, { maxLength: 3 }), (requests, live) => {
        const plan = planVoices(requests, live);
        expect(planVoices(requests, live)).toEqual(plan);
        expect(plan.accepted).toHaveLength(requests.length);
        const kept = requests.filter((_, i) => plan.accepted[i]).map((r) => ({ start: r.start, end: endOf(r) }));
        // `live` is assumed to respect the cap already (the ledger only holds planned voices),
        // so only check the combined set when it does.
        if (peakConcurrency(live) <= MAX_VOICES) {
          expect(peakConcurrency([...live, ...kept])).toBeLessThanOrEqual(MAX_VOICES);
          expect(plan.peak).toBe(peakConcurrency([...live, ...kept]));
        }
      }),
      { numRuns: 300 },
    );
  });

  it('property: a halt chime is accepted whenever nothing of equal priority blocks it', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 0, max: 2 }), { minLength: 1, maxLength: 12 }), (priorities) => {
        // All voices start together, so the only question is who survives the cap.
        const rs = priorities.map((p) => req(0, 0.2, p));
        const plan = planVoices(rs);
        const halts = priorities.filter((p) => p === 2).length;
        const acceptedHalts = priorities.filter((p, i) => p === 2 && plan.accepted[i]).length;
        expect(acceptedHalts).toBe(Math.min(halts, MAX_VOICES));
      }),
      { numRuns: 200 },
    );
  });
});

// ---------------------------------------------------------------------------
// Fake AudioContext: records the real node graph and every oscillator interval.
// ---------------------------------------------------------------------------
interface FakeNode {
  kind: string;
  connect: (target: unknown) => unknown;
  [k: string]: unknown;
}

function makeFakeContext() {
  const edges: Array<[FakeNode, unknown]> = [];
  const oscillators: Array<{ start: number; stop: number; type: string }> = [];
  const param = (v = 0) => ({
    value: v,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  });
  const node = (kind: string, extra: Record<string, unknown> = {}): FakeNode => {
    const n: FakeNode = {
      kind,
      connect: (target: unknown) => {
        edges.push([n, target]);
        return target;
      },
      disconnect: vi.fn(),
      ...extra,
    };
    return n;
  };
  const destination = node('destination');
  const ctx = {
    currentTime: 0,
    state: 'running',
    destination,
    resume: async () => undefined,
    close: async () => undefined,
    createGain: () => node('gain', { gain: param(1) }),
    createBiquadFilter: () => node('biquad', { type: 'lowpass', frequency: param(), Q: param() }),
    createDynamicsCompressor: () =>
      node('compressor', { threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createAnalyser: () => node('analyser', { fftSize: 2048, smoothingTimeConstant: 0 }),
    createStereoPanner: () => node('panner', { pan: param() }),
    createOscillator: () => {
      const rec = { start: Number.NaN, stop: Number.NaN, type: 'sine' };
      oscillators.push(rec);
      const osc = node('oscillator', {
        frequency: param(),
        start: (t: number) => void (rec.start = t),
        stop: (t: number) => void (rec.stop = t),
      });
      Object.defineProperty(osc, 'type', { get: () => rec.type, set: (v: string) => void (rec.type = v) });
      return osc;
    },
  };
  return { ctx, edges, oscillators, destination };
}

function cue(over: Partial<SonificationCue> & { offsetMs: number }): SonificationCue {
  return {
    nodeId: `n${over.offsetMs}`,
    line: 1,
    seqStart: 0,
    durationMs: 200,
    depth: 1,
    baseFrequencyHz: 220,
    endFrequencyHz: 220,
    timbre: 'sine',
    pulseCount: 1,
    pulseRateHz: 0,
    stereoPan: 0,
    gain: 0.1,
    isHaltChime: false,
    caption: 'c',
    ...over,
  };
}

const oscPeak = (oscs: ReadonlyArray<{ start: number; stop: number }>): number =>
  peakConcurrency(oscs.map((o) => ({ start: o.start, end: o.stop })));

describe('scheduleCues enforces the voice cap on the real node graph', () => {
  it('a dense synthetic burst never creates more than 3 simultaneous oscillators', () => {
    const f = makeFakeContext();
    const graph = buildGraph(f.ctx as unknown as BaseAudioContext);
    // 12 overlapping sawtooth stutter cues plus a halt chime in the middle.
    const cues = [
      ...Array.from({ length: 12 }, (_, i) => cue({ offsetMs: i * 20, timbre: 'sawtooth', pulseCount: 8, pulseRateHz: 18, durationMs: 400 })),
      cue({ offsetMs: 100, isHaltChime: true, durationMs: 500, gain: 0.2 }),
    ];
    const stats = scheduleCues(f.ctx as unknown as BaseAudioContext, graph.input, cues, 0);
    expect(f.oscillators.length).toBe(stats.scheduled);
    expect(stats.dropped).toBeGreaterThan(0);
    expect(stats.peak).toBeLessThanOrEqual(3);
    expect(oscPeak(f.oscillators)).toBeLessThanOrEqual(3);
    // The halt chime survives the pile-up.
    expect(f.oscillators.some((o) => o.type === 'sine' && o.stop - o.start > 0.45)).toBe(true);
  });

  it('a clean sequential schedule loses nothing', () => {
    const f = makeFakeContext();
    const graph = buildGraph(f.ctx as unknown as BaseAudioContext);
    const cues = Array.from({ length: 10 }, (_, i) => cue({ offsetMs: i * 300, durationMs: 200 }));
    const stats = scheduleCues(f.ctx as unknown as BaseAudioContext, graph.input, cues, 0);
    expect(stats.dropped).toBe(0);
    expect(stats.scheduled).toBe(10);
    expect(stats.peak).toBe(1);
  });

  it('real Hunt 1 Run A, Run B and the A/B diff schedule stay within 3 voices', async () => {
    const a = sonifyAnalysis((await run(HUNT1_RUN_A_SOURCE)).analysis);
    const b = sonifyAnalysis((await run(HUNT1_RUN_B_SOURCE)).analysis);
    const ab = scheduleDiffPlayback(a, b);
    for (const [label, schedule] of [['A', a], ['B', b], ['A/B', ab]] as const) {
      const f = makeFakeContext();
      const graph = buildGraph(f.ctx as unknown as BaseAudioContext);
      const stats = scheduleCues(f.ctx as unknown as BaseAudioContext, graph.input, schedule.cues, 0);
      expect(stats.scheduled, label).toBeGreaterThan(0);
      expect(oscPeak(f.oscillators), label).toBeLessThanOrEqual(3);
      expect(stats.peak, label).toBeLessThanOrEqual(3);
      // eslint-disable-next-line no-console
      console.info(`[voice-cap] Hunt 1 ${label}: cues=${schedule.cues.length} voices=${stats.scheduled} dropped=${stats.dropped} peak=${stats.peak}`);
    }
    // Sanity: the A/B diff itself is the real thing, not an empty schedule.
    expect(diffTraces((await run(HUNT1_RUN_A_SOURCE)).analysis, (await run(HUNT1_RUN_B_SOURCE)).analysis).hotspotDelta).toBeLessThan(0);
  });

  it('the ledger keeps a second scheduling call inside the same cap', () => {
    const f = makeFakeContext();
    const graph = buildGraph(f.ctx as unknown as BaseAudioContext);
    const ledger = new VoiceLedger();
    const ctx = f.ctx as unknown as BaseAudioContext;
    const burst = Array.from({ length: 3 }, () => cue({ offsetMs: 0, durationMs: 300 }));
    scheduleCues(ctx, graph.input, burst, 0, ledger);
    const second = scheduleCues(ctx, graph.input, [cue({ offsetMs: 0, durationMs: 300 })], 0.05, ledger);
    expect(second.dropped).toBe(1);
    expect(second.scheduled).toBe(0);
    expect(oscPeak(f.oscillators)).toBeLessThanOrEqual(3);
    ledger.clear();
    const third = scheduleCues(ctx, graph.input, [cue({ offsetMs: 0, durationMs: 300 })], 0.05, ledger);
    expect(third.scheduled).toBe(1);
  });

  it('the ledger forgets voices that already ended', () => {
    const ledger = new VoiceLedger();
    ledger.record({ start: 0, end: 1 });
    ledger.record({ start: 0, end: 5 });
    expect(ledger.snapshot(0.5)).toHaveLength(2);
    expect(ledger.snapshot(2)).toHaveLength(1);
    ledger.clear();
    expect(ledger.snapshot(0)).toHaveLength(0);
  });
});

describe('buildGraph keeps master -> analyser -> destination', () => {
  it('routes master into the analyser and only the analyser into the destination', () => {
    const f = makeFakeContext();
    buildGraph(f.ctx as unknown as BaseAudioContext);
    const intoDestination = f.edges.filter(([, to]) => to === f.destination).map(([from]) => from.kind);
    expect(intoDestination).toEqual(['analyser']);
    const analyserSources = f.edges.filter(([, to]) => (to as FakeNode).kind === 'analyser').map(([from]) => from.kind);
    expect(analyserSources).toEqual(['gain']); // the master gain
    const chain = f.edges.map(([from, to]) => `${from.kind}>${(to as FakeNode).kind}`);
    expect(chain).toEqual(['gain>biquad', 'biquad>compressor', 'compressor>gain', 'gain>analyser', 'analyser>destination']);
  });
});

describe('AudioEngine runtime cap', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubWindow() {
    const f = makeFakeContext();
    class FakeAudioContext {
      constructor() {
        return f.ctx as unknown as FakeAudioContext;
      }
    }
    vi.stubGlobal('window', { AudioContext: FakeAudioContext });
    return f;
  }

  it('playCue spam at one instant creates at most 3 oscillators and counts the drops', async () => {
    const f = stubWindow();
    const engine = new AudioEngine();
    for (let i = 0; i < 6; i++) await engine.playCue(cue({ offsetMs: 0, durationMs: 300 }));
    expect(f.oscillators).toHaveLength(3);
    expect(oscPeak(f.oscillators)).toBeLessThanOrEqual(3);
    expect(engine.voiceStats).toMatchObject({ scheduled: 3, dropped: 3 });
    expect(engine.voiceStats.peak).toBeLessThanOrEqual(3);
    engine.dispose();
  });

  it('playCue during playback shares the cap with the running schedule', async () => {
    const f = stubWindow();
    const engine = new AudioEngine();
    const schedule = {
      totalDurationMs: 600,
      maxPolyphony: 3,
      cues: Array.from({ length: 3 }, () => cue({ offsetMs: 0, durationMs: 500, timbre: 'sawtooth' })),
    };
    await engine.play(schedule, { onCue: () => undefined, onEnd: () => undefined });
    // Voices already scheduled are never preempted, so both earcons are dropped (even the halt chime).
    await engine.playCue(cue({ offsetMs: 0, durationMs: 200 }));
    await engine.playCue(cue({ offsetMs: 0, durationMs: 200, isHaltChime: true }));
    expect(oscPeak(f.oscillators)).toBeLessThanOrEqual(3);
    expect(f.oscillators).toHaveLength(3);
    expect(engine.voiceStats.dropped).toBe(2);
    engine.stop();
    // After stop() the ledger is empty again, so a new earcon plays.
    await engine.playCue(cue({ offsetMs: 0, durationMs: 200 }));
    expect(f.oscillators).toHaveLength(4);
    engine.dispose();
  });
});
