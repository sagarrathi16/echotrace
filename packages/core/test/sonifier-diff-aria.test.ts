import type { CallTreeNode, TraceAnalysisResult } from '@echotrace/core';
import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  baseFrequencyHz,
  buildTreeGridRows,
  checkAriaInvariants,
  computePulseDensity,
  diffTraces,
  generateBugfixSpec,
  scheduleDiffPlayback,
  sonifyAnalysis,
} from '@echotrace/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

function node(partial: Partial<CallTreeNode> & { id: string }): CallTreeNode {
  return {
    parentId: null,
    name: 'fn',
    line: 1,
    depth: 1,
    selfSteps: 2,
    totalSteps: 2,
    loopTicks: 0,
    isHotspot: false,
    exception: null,
    limitExceeded: false,
    children: [],
    ...partial,
  };
}

function analysisOf(rootNodes: CallTreeNode[], extra: Partial<TraceAnalysisResult> = {}): TraceAnalysisResult {
  return {
    language: 'typescript',
    totalEvents: 2,
    maxDepth: 1,
    hotspotCount: 0,
    haltedByLimit: false,
    hasException: false,
    rootNodes,
    hotspotFrames: [],
    diagnosticSummary: 'ok',
    ...extra,
  };
}

describe('sonifier', () => {
  it('PBT-02: baseFrequencyHz is strictly monotonic in depth and stays below 6000 Hz', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 127 }), fc.integer({ min: 1, max: 127 }), (x, y) => {
        const a = Math.min(x, y);
        const b = Math.max(x, y);
        fc.pre(a < b);
        expect(baseFrequencyHz(b)).toBeGreaterThan(baseFrequencyHz(a));
        expect(baseFrequencyHz(b)).toBeLessThan(6000);
      }),
      { numRuns: 500 },
    );
    expect(baseFrequencyHz(1)).toBeCloseTo(261.63, 2);
    expect(baseFrequencyHz(2)).toBeCloseTo(311.13, 1);
    expect(baseFrequencyHz(6)).toBeCloseTo(523.25, 1);
  });

  it('PBT-03: healthy shallow frames are soft sine, single pulse, gain <= 0.12', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 2 }), fc.integer({ min: 0, max: 7 }), (depth, ticks) => {
        const sched = sonifyAnalysis(analysisOf([node({ id: 'a', depth, loopTicks: ticks })]));
        const cue = sched.cues[0]!;
        expect(cue.timbre).toBe('sine');
        expect(cue.pulseCount).toBe(1);
        expect(cue.gain).toBeLessThanOrEqual(0.12);
        expect(Number.isInteger(cue.line) && cue.line >= 1).toBe(true);
      }),
    );
  });

  it('PBT-03: pulse density is monotonic up to 18 Hz and voices never exceed 3', () => {
    fc.assert(
      fc.property(fc.integer({ min: 8, max: 5000 }), fc.integer({ min: 8, max: 5000 }), (x, y) => {
        const t1 = Math.min(x, y);
        const t2 = Math.max(x, y);
        const d1 = computePulseDensity(t1);
        const d2 = computePulseDensity(t2);
        expect(d2.pulseCount).toBeGreaterThanOrEqual(d1.pulseCount);
        expect(d2.pulseRateHz).toBeGreaterThanOrEqual(d1.pulseRateHz);
        expect(d2.pulseRateHz).toBeLessThanOrEqual(18);
      }),
    );
    expect(computePulseDensity(12)).toEqual({ pulseCount: 5, pulseRateHz: 10 });
    expect(computePulseDensity(4)).toEqual({ pulseCount: 1, pulseRateHz: 0 });
  });

  it('hotspots are sawtooth; halts play a descending discordant chime; cues carry line + nodeId in order', async () => {
    const a = await run(HUNT1_RUN_A_SOURCE);
    const sched = sonifyAnalysis(a.analysis);
    expect(sched.cues.some((c) => c.timbre === 'sawtooth' && !c.isHaltChime)).toBe(true);
    expect(sched.maxPolyphony).toBeLessThanOrEqual(3);
    let prev = -1;
    for (const cue of sched.cues) {
      expect(cue.line).toBeGreaterThanOrEqual(1);
      expect(cue.nodeId.length).toBeGreaterThan(0);
      expect(cue.offsetMs).toBeGreaterThanOrEqual(prev);
      expect(cue.gain).toBeLessThanOrEqual(0.35);
      expect(Math.abs(cue.stereoPan)).toBeLessThanOrEqual(0.45);
      prev = cue.offsetMs;
    }
    const halted = await run('while(true){}');
    const chime = sonifyAnalysis(halted.analysis).cues.filter((c) => c.isHaltChime);
    expect(chime.length).toBeGreaterThanOrEqual(2);
    expect(chime[0]!.endFrequencyHz).toBeLessThan(chime[0]!.baseFrequencyHz);
  });

  it('A/B playback schedules Run A, a 300 ms gap, then Run B', async () => {
    const a = sonifyAnalysis((await run(HUNT1_RUN_A_SOURCE)).analysis);
    const b = sonifyAnalysis((await run(HUNT1_RUN_B_SOURCE)).analysis);
    const diff = scheduleDiffPlayback(a, b);
    expect(diff.runBStartMs).toBe(a.totalDurationMs + 300);
    const firstB = diff.cues.find((c) => c.run === 'B')!;
    expect(firstB.offsetMs).toBe(a.totalDurationMs + 300);
    const lastA = [...diff.cues].reverse().find((c) => c.run === 'A')!;
    expect(firstB.offsetMs - (lastA.offsetMs + lastA.durationMs)).toBeGreaterThanOrEqual(300);
  });
});

describe('diff + bugfix spec', () => {
  it('PBT-08: diff deltas are exact', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 5000 }), fc.integer({ min: 0, max: 9 }), fc.integer({ min: 0, max: 9 }), (sa, sb, ha, hb) => {
        const d = diffTraces(analysisOf([], { totalEvents: sa, hotspotCount: ha }), analysisOf([], { totalEvents: sb, hotspotCount: hb }));
        expect(d.stepDelta).toBe(sb - sa);
        expect(d.hotspotDelta).toBe(hb - ha);
      }),
    );
  });

  it('A/B of the real N+1 hunt shows fewer steps and fewer hotspots', async () => {
    const a = (await run(HUNT1_RUN_A_SOURCE)).analysis;
    const b = (await run(HUNT1_RUN_B_SOURCE)).analysis;
    const d = diffTraces(a, b);
    expect(d.stepDelta).toBeLessThan(0);
    expect(d.hotspotDelta).toBeLessThan(0);
    expect(d.summary).toContain('hotspots');
  });

  it('PBT-08: generateBugfixSpec emits all three headings and SHALL CONTINUE TO', async () => {
    const defects = [
      (await run(HUNT1_RUN_A_SOURCE)).analysis,
      (await run('while(true){}')).analysis,
      (await run("function f(){ throw new Error('x'); }\nf();")).analysis,
    ];
    for (const a of defects) {
      const md = generateBugfixSpec(a);
      expect(md).toContain('Current Behavior (Defect)');
      expect(md).toContain('Expected Behavior (Correct)');
      expect(md).toContain('Unchanged Behavior (Regression Prevention)');
      expect(md).toContain('SHALL CONTINUE TO');
    }
    expect(generateBugfixSpec(defects[0]!)).toContain('findProduct');
    // verify-kiro probe shape: no root nodes, one hotspot frame
    const probe = generateBugfixSpec(analysisOf([], { hotspotCount: 1, hotspotFrames: [node({ id: 'hs', name: 'fetchUserOrders', line: 12, depth: 2, loopTicks: 24, isHotspot: true })] }));
    expect(probe).toContain('fetchUserOrders');
    expect(probe).toContain('SHALL CONTINUE TO');
  });
});

describe('aria validator', () => {
  it('PBT-05: generated trees yield valid, contiguous rows', () => {
    const build = (depth: number, parentId: string | null, counter: { n: number }, budget: number): CallTreeNode[] => {
      const out: CallTreeNode[] = [];
      const count = Math.min(budget, 1 + (counter.n++ % 3));
      for (let i = 0; i < count; i++) {
        const id = `g${counter.n++}`;
        out.push(node({ id, parentId, depth, children: depth < 4 ? build(depth + 1, id, counter, budget - 1) : [] }));
      }
      return out;
    };
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 3 }), fc.integer({ min: 0, max: 50 }), (budget, seed) => {
        const tree = build(1, null, { n: seed }, budget);
        const rows = buildTreeGridRows(tree, 'all');
        expect(checkAriaInvariants(tree).valid).toBe(true);
        for (const r of rows) {
          expect(r.ariaLevel).toBeGreaterThanOrEqual(1);
          expect(r.ariaPosInSet).toBeGreaterThanOrEqual(1);
          expect(r.ariaPosInSet).toBeLessThanOrEqual(r.ariaSetSize);
          expect(r.hasChildren ? typeof r.ariaExpanded === 'boolean' : r.ariaExpanded === undefined).toBe(true);
        }
      }),
    );
  });

  it('flags wrong depth, assertive live regions, short debounce and missing speech cancel', () => {
    const bad = [node({ id: 'x', depth: 3 })];
    const report = checkAriaInvariants(bad, { livePoliteness: 'assertive', debounceMs: 50, cancelsSpeech: false });
    const codes = report.violations.map((v) => v.code);
    expect(report.valid).toBe(false);
    expect(codes).toEqual(
      expect.arrayContaining(['NON_MONOTONIC_DEPTH', 'ASSERTIVE_LIVE_FORBIDDEN', 'LIVE_DEBOUNCE_TOO_SHORT', 'SPEECH_CANCEL_REQUIRED']),
    );
  });

  it('collapsed parents hide children and report aria-expanded=false', () => {
    const child = node({ id: 'c', parentId: 'p', depth: 2 });
    const parent = node({ id: 'p', children: [child] });
    expect(buildTreeGridRows([parent], new Set()).map((r) => [r.id, r.ariaExpanded])).toEqual([['p', false]]);
    expect(buildTreeGridRows([parent], new Set(['p'])).map((r) => r.id)).toEqual(['p', 'c']);
  });

  it('the ticks cell reads as words a screen reader can say: 1 tick, 0 and 2 ticks, and Hotspot first when hot', () => {
    const kids = [
      node({ id: 'a', parentId: 'r', depth: 2, loopTicks: 0 }),
      node({ id: 'b', parentId: 'r', depth: 2, loopTicks: 1 }),
      node({ id: 'c', parentId: 'r', depth: 2, loopTicks: 2 }),
      node({ id: 'd', parentId: 'r', depth: 2, loopTicks: 9, isHotspot: true }),
    ];
    const rows = buildTreeGridRows([node({ id: 'r', children: kids })], 'all');
    expect(rows.slice(1).map((r) => r.values[2])).toEqual(['0 ticks', '1 tick', '2 ticks', 'Hotspot 9 ticks']);
  });
});
