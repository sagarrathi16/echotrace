import type { SonificationCue, SonificationSchedule } from '@echotrace/core';
import type { CursorEvent } from './cursor';
import { PlaybackCursor } from './cursor';

/**
 * Signal chain (REQ-03.3), per voice: Oscillator -> envelope Gain -> StereoPanner (additive, +/-0.45),
 * then the shared bus: lowpass 2400 Hz -> DynamicsCompressor -> master Gain -> AnalyserNode (fftSize 1024)
 * -> destination.
 *
 * The analyser sits AFTER the master gain on purpose: Mute All ramps master to 0, so the radar
 * flattens because the analysed signal really is silent. No separate "muted" flag is needed.
 *
 * Polyphony: at most MAX_VOICES (3) oscillators sound at once. Every voice (each pulse of a burst,
 * each single cue, and each keyboard earcon) is admitted through `planVoices`, so the cap holds
 * even when a keyboard earcon lands on top of a running schedule.
 */
export interface AudioGraph {
  ctx: BaseAudioContext;
  input: GainNode;
  analyser: AnalyserNode;
  master: GainNode;
}

export const LOWPASS_HZ = 2400;
const LOOKAHEAD_S = 0.06;

export function buildGraph(ctx: BaseAudioContext): AudioGraph {
  const input = ctx.createGain();
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = LOWPASS_HZ;
  lowpass.Q.value = 0.707;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -3;
  compressor.knee.value = 0;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.1;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.55;
  const master = ctx.createGain();
  master.gain.value = 1;
  // The analyser sits after the master gain so Mute All visibly flattens the sonar waveform.
  input.connect(lowpass);
  lowpass.connect(compressor);
  compressor.connect(master);
  master.connect(analyser);
  analyser.connect(ctx.destination);
  return { ctx, input, analyser, master };
}

function scheduleVoice(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cue: SonificationCue,
  start: number,
  durationS: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = cue.timbre;
  osc.frequency.setValueAtTime(cue.baseFrequencyHz, start);
  if (cue.endFrequencyHz !== cue.baseFrequencyHz) {
    osc.frequency.exponentialRampToValueAtTime(cue.endFrequencyHz, start + durationS);
  }
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  // Attack long enough for low-pitched plucks to actually reach `cue.gain` (still click-free).
  const attackS = Math.max(0.004, Math.min(0.012, durationS * 0.25));
  env.gain.linearRampToValueAtTime(cue.gain, start + attackS);
  env.gain.exponentialRampToValueAtTime(0.0001, start + durationS);
  // Pan is strictly additive; pitch, timbre and pulse rate carry all information in mono.
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.max(-0.45, Math.min(0.45, cue.stereoPan));
  osc.connect(env);
  env.connect(pan);
  pan.connect(destination);
  osc.start(start);
  osc.stop(start + durationS + 0.02);
}

/** Hard ceiling on simultaneous oscillators (REQ-03.2, mono-safe and clip-safe). */
export const MAX_VOICES = 3;
/** Seconds an oscillator keeps running after its envelope ends (matches `osc.stop(start + dur + tail)`). */
export const VOICE_TAIL_S = 0.02;

export interface VoiceRequest {
  /** Audio-clock start, seconds. */
  start: number;
  durationS: number;
  /** Higher wins when the cap is full. */
  priority: number;
}

/** A voice that is already scheduled on the audio clock. Occupies a slot over [start, end). */
export interface LiveVoice {
  start: number;
  end: number;
}

export interface VoicePlan {
  /** `accepted[i]` is true when `requests[i]` may sound. */
  accepted: boolean[];
  /** Highest number of simultaneous voices in the final set (live + accepted). */
  peak: number;
}

export interface VoiceStats {
  scheduled: number;
  dropped: number;
  peak: number;
}

/** Halt chime > sawtooth hotspot burst > everything else (healthy sine / triangle). */
export function voicePriority(cue: Pick<SonificationCue, 'isHaltChime' | 'timbre'>): number {
  if (cue.isHaltChime) return 2;
  return cue.timbre === 'sawtooth' ? 1 : 0;
}

const endOfRequest = (r: VoiceRequest): number => r.start + r.durationS + VOICE_TAIL_S;

/** Peak overlap of half-open intervals [start, end). Touching intervals do not overlap. */
function peakOverlap(intervals: ReadonlyArray<LiveVoice>): number {
  const events: Array<[number, number]> = [];
  for (const v of intervals) {
    if (v.end > v.start) events.push([v.start, 1], [v.end, -1]);
  }
  events.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let cur = 0;
  let peak = 0;
  for (const [, d] of events) {
    cur += d;
    if (cur > peak) peak = cur;
  }
  return peak;
}

/**
 * Pure voice admission. Voices are considered by priority (highest first), then by start time, then by
 * request order, so the outcome is deterministic. A voice is accepted only if the number of simultaneous
 * voices stays <= `max` across its whole lifetime (including voices already on the ledger). Voices that
 * are already scheduled are never preempted, and an accepted voice is never shortened.
 */
export function planVoices(requests: readonly VoiceRequest[], live: readonly LiveVoice[] = [], max: number = MAX_VOICES): VoicePlan {
  const order = requests
    .map((_, i) => i)
    .sort((a, b) => {
      const ra = requests[a] as VoiceRequest;
      const rb = requests[b] as VoiceRequest;
      return rb.priority - ra.priority || ra.start - rb.start || a - b;
    });

  // Kept intervals, sorted by start, so a candidate only inspects its neighbourhood.
  const kept: LiveVoice[] = [];
  let maxLen = 0;
  const insert = (v: LiveVoice): void => {
    let lo = 0;
    let hi = kept.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((kept[mid] as LiveVoice).start <= v.start) lo = mid + 1;
      else hi = mid;
    }
    kept.splice(lo, 0, v);
    maxLen = Math.max(maxLen, v.end - v.start);
  };
  for (const v of live) if (v.end > v.start) insert({ start: v.start, end: v.end });

  const firstAtOrAfter = (t: number): number => {
    let lo = 0;
    let hi = kept.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if ((kept[mid] as LiveVoice).start < t) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const fits = (s: number, e: number): boolean => {
    const overlapping: LiveVoice[] = [];
    for (let i = firstAtOrAfter(s - maxLen); i < kept.length; i++) {
      const k = kept[i] as LiveVoice;
      if (k.start >= e) break;
      if (k.end > s) overlapping.push(k);
    }
    if (overlapping.length < max) return true;
    // Concurrency only rises where a voice starts, so check the candidate's start and each overlapping start.
    const points = [s, ...overlapping.map((k) => k.start).filter((t) => t > s)];
    for (const t of points) {
      let n = 0;
      for (const k of overlapping) if (k.start <= t && t < k.end) n++;
      if (n >= max) return false;
    }
    return true;
  };

  const accepted: boolean[] = requests.map(() => false);
  for (const i of order) {
    const r = requests[i] as VoiceRequest;
    const s = r.start;
    const e = endOfRequest(r);
    if (!(e > s)) continue;
    if (fits(s, e)) {
      accepted[i] = true;
      insert({ start: s, end: e });
    }
  }
  return { accepted, peak: peakOverlap(kept) };
}

/**
 * Voices already scheduled on the audio clock. Shared by `play()` and `playCue()` so a keyboard earcon
 * cannot stack on top of a running schedule. Voices can be tagged with an owner (the playback session)
 * so `stop()` frees exactly the voices it silenced.
 */
export class VoiceLedger {
  private voices: Array<LiveVoice & { owner: unknown }> = [];

  record(voice: LiveVoice, owner: unknown = null): void {
    this.voices.push({ start: voice.start, end: voice.end, owner });
  }

  /** Voices still sounding or scheduled after `now`. Prunes voices that have ended. */
  snapshot(now: number): LiveVoice[] {
    this.voices = this.voices.filter((v) => v.end > now);
    return this.voices.map((v) => ({ start: v.start, end: v.end }));
  }

  release(owner: unknown): void {
    this.voices = this.voices.filter((v) => v.owner !== owner);
  }

  clear(): void {
    this.voices = [];
  }
}

/**
 * Schedule every pulse of every cue on `ctx`, relative to `startTime` (seconds). Every voice is admitted
 * through `planVoices`, so at most MAX_VOICES oscillators ever sound at once. Pass a `ledger` to share
 * the cap with voices scheduled by earlier calls.
 */
export function scheduleCues(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cues: readonly SonificationCue[],
  startTime: number,
  ledger?: VoiceLedger,
  owner: unknown = null,
): VoiceStats {
  const voices: Array<{ cue: SonificationCue; start: number; durationS: number }> = [];
  for (const cue of cues) {
    const base = startTime + cue.offsetMs / 1000;
    if (cue.pulseCount > 1 && cue.pulseRateHz > 0) {
      const interval = 1 / cue.pulseRateHz;
      const pulseDur = Math.min(0.06, interval * 0.7);
      for (let p = 0; p < cue.pulseCount; p++) voices.push({ cue, start: base + p * interval, durationS: pulseDur });
    } else {
      voices.push({ cue, start: base, durationS: cue.durationMs / 1000 });
    }
  }
  const plan = planVoices(
    voices.map((v) => ({ start: v.start, durationS: v.durationS, priority: voicePriority(v.cue) })),
    ledger ? ledger.snapshot(ctx.currentTime) : [],
  );
  let scheduled = 0;
  voices.forEach((v, i) => {
    if (!plan.accepted[i]) return;
    scheduleVoice(ctx, destination, v.cue, v.start, v.durationS);
    ledger?.record({ start: v.start, end: v.start + v.durationS + VOICE_TAIL_S }, owner);
    scheduled++;
  });
  return { scheduled, dropped: voices.length - scheduled, peak: plan.peak };
}

export interface RenderStats {
  channels: number;
  durationMs: number;
  left: { peak: number; rms: number };
  right: { peak: number; rms: number };
  /** (L + R) / 2: what a single laptop speaker plays. */
  mono: { peak: number; rms: number };
}

function stats(data: Float32Array): { peak: number; rms: number } {
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i] as number;
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sum += v * v;
  }
  return { peak, rms: data.length > 0 ? Math.sqrt(sum / data.length) : 0 };
}

/** Render cues through the real graph on an OfflineAudioContext and measure levels (stereo + mono downmix). */
export async function renderCuesOffline(cues: readonly SonificationCue[], sampleRate = 44_100): Promise<RenderStats> {
  const first = cues.reduce((m, c) => Math.min(m, c.offsetMs), Number.POSITIVE_INFINITY);
  const shift = Number.isFinite(first) ? first : 0;
  const rebased = cues.map((c) => ({ ...c, offsetMs: c.offsetMs - shift }));
  const totalMs = rebased.reduce((m, c) => Math.max(m, c.offsetMs + c.durationMs), 0) + 250;
  const ctx = new OfflineAudioContext(2, Math.ceil((totalMs / 1000) * sampleRate), sampleRate);
  const graph = buildGraph(ctx);
  scheduleCues(ctx, graph.input, rebased, 0);
  const buffer = await ctx.startRendering();
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) mono[i] = ((left[i] as number) + (right[i] as number)) / 2;
  return { channels: buffer.numberOfChannels, durationMs: totalMs, left: stats(left), right: stats(right), mono: stats(mono) };
}

export interface PlayHandlers {
  onCue: (event: CursorEvent) => void;
  onEnd: () => void;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private graph: AudioGraph | null = null;
  private muted = false;
  private session: { gain: GainNode; cursor: PlaybackCursor; t0: number } | null = null;
  private readonly ledger = new VoiceLedger();
  private readonly stats: VoiceStats = { scheduled: 0, dropped: 0, peak: 0 };

  /** Running totals since this engine was created: voices played, voices dropped by the cap, peak overlap (<= 3). */
  get voiceStats(): Readonly<VoiceStats> {
    return { ...this.stats };
  }

  private account(s: VoiceStats): void {
    this.stats.scheduled += s.scheduled;
    this.stats.dropped += s.dropped;
    this.stats.peak = Math.max(this.stats.peak, s.peak);
  }

  get analyser(): AnalyserNode | null {
    return this.graph?.analyser ?? null;
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  /** Milliseconds since the current playback started (audio clock), or 0 when idle. */
  elapsedMs(): number {
    if (!this.ctx || !this.session) return 0;
    return (this.ctx.currentTime - this.session.t0) * 1000;
  }

  private async ensure(): Promise<AudioGraph> {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor({ latencyHint: 'interactive' });
      this.graph = buildGraph(this.ctx);
      this.graph.master.gain.value = this.muted ? 0 : 1;
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.graph as AudioGraph;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.graph) {
      this.graph.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.01);
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  async play(schedule: SonificationSchedule, handlers: PlayHandlers): Promise<void> {
    this.stop();
    const graph = await this.ensure();
    const ctx = graph.ctx as AudioContext;
    const t0 = ctx.currentTime + LOOKAHEAD_S;
    const gain = ctx.createGain();
    gain.connect(graph.input);
    this.account(scheduleCues(ctx, gain, schedule.cues, t0, this.ledger, gain));
    const cursor = new PlaybackCursor(
      () => (ctx.currentTime - t0) * 1000,
      schedule.cues,
      schedule.totalDurationMs,
      handlers.onCue,
      () => {
        this.session = null;
        this.ledger.release(gain);
        gain.disconnect();
        handlers.onEnd();
      },
    );
    this.session = { gain, cursor, t0 };
    cursor.start();
  }

  /** Immediate single-cue earcon (keyboard stepping). */
  async playCue(cue: SonificationCue): Promise<void> {
    const graph = await this.ensure();
    const ctx = graph.ctx as AudioContext;
    this.account(scheduleCues(ctx, graph.input, [{ ...cue, offsetMs: 0 }], ctx.currentTime + 0.01, this.ledger));
  }

  stop(): void {
    if (!this.session || !this.ctx) return;
    const { gain, cursor } = this.session;
    cursor.stop();
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
    setTimeout(() => gain.disconnect(), 120);
    // The session's voices are faded out, so their slots are free again.
    this.ledger.release(gain);
    this.session = null;
  }

  dispose(): void {
    this.stop();
    this.ledger.clear();
    void this.ctx?.close();
    this.ctx = null;
    this.graph = null;
  }
}
