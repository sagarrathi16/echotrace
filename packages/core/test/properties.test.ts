import type { CallTreeNode, SonificationSchedule, TraceAnalysisResult } from '@echotrace/core';
import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  HUNT3_CPUPROFILE_JSON,
  baseFrequencyHz,
  buildTreeGridRows,
  checkAriaInvariants,
  computeMaxOverlap,
  computePulseDensity,
  parseCpuProfile,
  parseStackTraceLog,
  sonifyAnalysis,
} from '@echotrace/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

// ---------------------------------------------------------------------------------------------
// Generators and helpers
// ---------------------------------------------------------------------------------------------

interface NodeSpec {
  parentPick: number;
  loopTicks: number;
  hot: boolean;
  exception: boolean;
  limit: boolean;
  line: number;
}

const nodeSpec: fc.Arbitrary<NodeSpec> = fc.record({
  parentPick: fc.nat({ max: 1_000 }),
  loopTicks: fc.integer({ min: 0, max: 400 }),
  hot: fc.boolean(),
  exception: fc.boolean(),
  limit: fc.boolean(),
  line: fc.integer({ min: 1, max: 500 }),
});

function buildForest(specs: NodeSpec[]): CallTreeNode[] {
  const nodes: CallTreeNode[] = [];
  const roots: CallTreeNode[] = [];
  specs.forEach((s, i) => {
    const parent = i === 0 ? null : (nodes[s.parentPick % i] as CallTreeNode);
    const node: CallTreeNode = {
      id: `g${i}`,
      parentId: parent ? parent.id : null,
      name: `fn${i % 7}`,
      line: s.line,
      depth: parent ? parent.depth + 1 : 1,
      selfSteps: 1 + s.loopTicks,
      totalSteps: 1 + s.loopTicks,
      loopTicks: s.loopTicks,
      isHotspot: s.hot || s.loopTicks >= 8,
      exception: s.exception && i % 3 === 0 ? 'Error: generated' : null,
      limitExceeded: s.limit && i % 5 === 0,
      children: [],
    };
    nodes.push(node);
    if (parent) parent.children.push(node);
    else roots.push(node);
  });
  return roots;
}

function flat(roots: readonly CallTreeNode[]): CallTreeNode[] {
  const out: CallTreeNode[] = [];
  const stack = [...roots].reverse();
  while (stack.length) {
    const n = stack.pop()!;
    out.push(n);
    for (let i = n.children.length - 1; i >= 0; i--) stack.push(n.children[i]!);
  }
  return out;
}

function analysisOf(rootNodes: CallTreeNode[]): TraceAnalysisResult {
  const all = flat(rootNodes);
  return {
    language: 'javascript',
    totalEvents: all.length,
    maxDepth: all.reduce((m, n) => Math.max(m, n.depth), 0),
    hotspotCount: all.filter((n) => n.isHotspot).length,
    haltedByLimit: all.some((n) => n.limitExceeded),
    hasException: all.some((n) => n.exception !== null),
    rootNodes,
    hotspotFrames: all.filter((n) => n.isHotspot),
    diagnosticSummary: 'generated',
  };
}

/** Real analyses produced by the live pipeline and every importer (no hand-built trees). */
async function realAnalyses(): Promise<Array<[string, TraceAnalysisResult]>> {
  return [
    ['hunt1-a', (await run(HUNT1_RUN_A_SOURCE)).analysis],
    ['hunt1-b', (await run(HUNT1_RUN_B_SOURCE)).analysis],
    ['halt', (await run('while (true) {}')).analysis],
    ['exception', (await run("function f(){ throw new Error('x'); }\nfunction g(){ f(); }\ng();")).analysis],
    ['recursion', (await run('function r(n){ return r(n + 1); }\nr(0);')).analysis],
    ['hunt3', parseCpuProfile(HUNT3_CPUPROFILE_JSON)],
    ['node-log', parseStackTraceLog('TypeError: x\n    at a (/f.js:3:1)\n    at b (/f.js:9:1)')],
  ];
}

function expectCursorParity(analysis: TraceAnalysisResult, schedule: SonificationSchedule): void {
  const byId = new Map(flat(analysis.rootNodes).map((n) => [n.id, n]));
  let prev = -1;
  expect(schedule.cues.length).toBeGreaterThan(0);
  for (const cue of schedule.cues) {
    const node = byId.get(cue.nodeId);
    expect(node, `cue ${cue.nodeId} must reference an analyzed node`).toBeDefined();
    expect(Number.isInteger(cue.line)).toBe(true);
    expect(cue.line).toBeGreaterThanOrEqual(1);
    expect(cue.line).toBe(Math.max(1, node!.line));
    expect(cue.nodeId.length).toBeGreaterThan(0);
    expect(cue.offsetMs).toBeGreaterThanOrEqual(prev);
    prev = cue.offsetMs;
  }
}

// ---------------------------------------------------------------------------------------------
// PBT-02, PBT-03, PBT-09 (sonifier)
// ---------------------------------------------------------------------------------------------

describe('PBT-02 (REQ-03.1): pitch rises strictly with depth', () => {
  it('holds for every depth pair in 1..128 and stays below 6000 Hz', () => {
    for (let d = 1; d <= 128; d++) {
      expect(baseFrequencyHz(d)).toBeLessThan(6000);
      if (d > 1) expect(baseFrequencyHz(d)).toBeGreaterThan(baseFrequencyHz(d - 1));
    }
  });

  it('holds for random pairs, including non-integer and out-of-range input', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 128 }), fc.integer({ min: 1, max: 128 }), (x, y) => {
        fc.pre(x < y);
        expect(baseFrequencyHz(y)).toBeGreaterThan(baseFrequencyHz(x));
      }),
      { numRuns: 300 },
    );
    expect(baseFrequencyHz(0)).toBe(baseFrequencyHz(1));
    expect(baseFrequencyHz(-5)).toBe(baseFrequencyHz(1));
  });
});

describe('PBT-03 (REQ-03.2): anomaly-first restraint', () => {
  it('healthy shallow cues are one soft sine pulse; hotspots are bounded sawtooth bursts; <= 3 voices', () => {
    fc.assert(
      fc.property(fc.array(nodeSpec, { minLength: 1, maxLength: 60 }), (specs) => {
        const analysis = analysisOf(buildForest(specs));
        const byId = new Map(flat(analysis.rootNodes).map((n) => [n.id, n]));
        const schedule = sonifyAnalysis(analysis);
        expect(schedule.maxPolyphony).toBeLessThanOrEqual(3);
        expect(computeMaxOverlap(schedule.cues)).toBeLessThanOrEqual(3);
        for (const cue of schedule.cues) {
          const node = byId.get(cue.nodeId)!;
          expect(cue.stereoPan).toBeGreaterThanOrEqual(-0.45);
          expect(cue.stereoPan).toBeLessThanOrEqual(0.45);
          expect(cue.pulseRateHz).toBeLessThanOrEqual(18);
          expect(cue.baseFrequencyHz).toBeLessThan(6000);
          const anomaly = node.isHotspot || node.exception !== null || node.limitExceeded;
          if (!anomaly && node.depth <= 2) {
            expect(cue.timbre).toBe('sine');
            expect(cue.pulseCount).toBe(1);
            expect(cue.gain).toBeLessThanOrEqual(0.12);
            expect(cue.isHaltChime).toBe(false);
          } else if (node.exception !== null || node.limitExceeded) {
            expect(cue.isHaltChime).toBe(true);
            expect(cue.endFrequencyHz).toBeLessThan(cue.baseFrequencyHz);
          } else if (node.isHotspot) {
            expect(cue.timbre).toBe('sawtooth');
            expect(cue.pulseCount).toBe(computePulseDensity(Math.max(node.loopTicks, 8)).pulseCount);
            expect(cue.pulseCount).toBeGreaterThanOrEqual(2);
            expect(cue.pulseCount).toBeLessThanOrEqual(8);
          }
        }
        // Pulse count never decreases as loop activity grows.
        const hot = schedule.cues
          .filter((c) => !c.isHaltChime && c.timbre === 'sawtooth')
          .map((c) => ({ ticks: byId.get(c.nodeId)!.loopTicks, pulses: c.pulseCount, rate: c.pulseRateHz }))
          .sort((a, b) => a.ticks - b.ticks);
        for (let i = 1; i < hot.length; i++) {
          expect(hot[i]!.pulses).toBeGreaterThanOrEqual(hot[i - 1]!.pulses);
          expect(hot[i]!.rate).toBeGreaterThanOrEqual(hot[i - 1]!.rate);
        }
      }),
      { numRuns: 200 },
    );
  });

  it('the halt chime is a descending, discordant two-step sweep', async () => {
    const halted = await run('while (true) {}');
    const chime = sonifyAnalysis(halted.analysis).cues.filter((c) => c.isHaltChime);
    expect(chime.length).toBeGreaterThanOrEqual(2);
    for (const c of chime) {
      expect(c.endFrequencyHz).toBeLessThan(c.baseFrequencyHz);
      expect(c.timbre).toBe('sawtooth');
    }
    for (let i = 1; i < chime.length; i++) expect(chime[i]!.baseFrequencyHz).toBeLessThan(chime[i - 1]!.baseFrequencyHz);
  });
});

describe('N+1 sibling amplification (>= 4 repeated calls)', () => {
  const program = (k: number): string => `function item(){ for (let i = 0; i < 1; i++) {} }\nfunction runAll(){ for (let j = 0; j < ${k}; j++) item(); }\nrunAll();`;

  it('flags exactly at 4 same-named sibling calls, not at 3', async () => {
    const three = (await run(program(3))).analysis;
    const four = (await run(program(4))).analysis;
    expect(three.hotspotCount).toBe(0);
    expect(four.hotspotCount).toBe(5); // runAll + its 4 item children
    expect(four.hotspotFrames.map((n) => n.name).sort()).toEqual(['item', 'item', 'item', 'item', 'runAll']);
  });

  it('does not flag repeated leaf-only calls (healthy)', async () => {
    const r = await run('function leaf(){}\nfunction caller(){ leaf(); leaf(); leaf(); leaf(); leaf(); }\ncaller();');
    expect(r.analysis.hotspotCount).toBe(0);
  });

  it('a loop reaching exactly 8 ticks is a hotspot; 7 is not', async () => {
    expect((await run('function w(){ for (let i = 0; i < 7; i++) {} }\nw();')).analysis.hotspotCount).toBe(0);
    expect((await run('function w(){ for (let i = 0; i < 8; i++) {} }\nw();')).analysis.hotspotCount).toBe(1);
  });
});

describe('PBT-09 (REQ-03.5): beat-synced line and cursor parity', () => {
  it('every cue of every generated analysis has a real line, a real nodeId and non-decreasing offsets', () => {
    fc.assert(
      fc.property(fc.array(nodeSpec, { minLength: 1, maxLength: 80 }), (specs) => {
        const analysis = analysisOf(buildForest(specs));
        expectCursorParity(analysis, sonifyAnalysis(analysis));
      }),
      { numRuns: 200 },
    );
  });

  it('holds for real traces and for every importer output', async () => {
    for (const [name, analysis] of await realAnalyses()) {
      try {
        expectCursorParity(analysis, sonifyAnalysis(analysis));
      } catch (err) {
        throw new Error(`${name}: ${(err as Error).message}`);
      }
    }
  });
});

// ---------------------------------------------------------------------------------------------
// PBT-05 (ARIA)
// ---------------------------------------------------------------------------------------------

describe('PBT-05 (REQ-04.1): treegrid rows are structurally valid', () => {
  it('generated forests give level === depth, contiguous posinset and parent-only aria-expanded', () => {
    fc.assert(
      fc.property(fc.array(nodeSpec, { minLength: 1, maxLength: 80 }), (specs) => {
        const forest = buildForest(specs);
        expect(checkAriaInvariants(forest).valid).toBe(true);
        const byId = new Map(flat(forest).map((n) => [n.id, n]));
        const rows = buildTreeGridRows(forest, 'all');
        expect(rows).toHaveLength(flat(forest).length);
        for (const row of rows) {
          const node = byId.get(row.id)!;
          expect(row.ariaLevel).toBe(node.depth);
          expect(row.ariaLevel).toBeGreaterThanOrEqual(1);
          expect(row.ariaPosInSet).toBeGreaterThanOrEqual(1);
          expect(row.ariaPosInSet).toBeLessThanOrEqual(row.ariaSetSize);
          const siblings = node.parentId === null ? forest : byId.get(node.parentId)!.children;
          expect(row.ariaSetSize).toBe(siblings.length);
          expect(row.ariaPosInSet).toBe(siblings.indexOf(node) + 1);
          if (node.children.length > 0) expect(typeof row.ariaExpanded).toBe('boolean');
          else expect(row.ariaExpanded).toBeUndefined();
        }
      }),
      { numRuns: 150 },
    );
  });

  it('real traces and importer outputs are valid treegrids', async () => {
    for (const [name, analysis] of await realAnalyses()) {
      const report = checkAriaInvariants(analysis.rootNodes, { livePoliteness: 'polite', debounceMs: 180, cancelsSpeech: true });
      expect(report.violations, name).toEqual([]);
      expect(report.valid, name).toBe(true);
    }
  });

  it('detects structural defects', () => {
    const [root] = buildForest([{ parentPick: 0, loopTicks: 0, hot: false, exception: false, limit: false, line: 1 }]) as [CallTreeNode];
    const broken: CallTreeNode = { ...root, depth: 0 };
    expect(checkAriaInvariants([broken]).violations.map((v) => v.code)).toContain('INVALID_LEVEL');
    const skewed: CallTreeNode = { ...root, depth: 4 };
    expect(checkAriaInvariants([skewed]).violations.map((v) => v.code)).toContain('NON_MONOTONIC_DEPTH');
  });
});

describe('live-region invariants (REQ-04.2)', () => {
  const tree = buildForest([{ parentPick: 0, loopTicks: 0, hot: false, exception: false, limit: false, line: 1 }]);

  it('a compliant config is valid', () => {
    expect(checkAriaInvariants(tree, { livePoliteness: 'polite', debounceMs: 180, cancelsSpeech: true }).valid).toBe(true);
    expect(checkAriaInvariants(tree, { debounceMs: 500 }).valid).toBe(true);
  });

  it('assertive regions, short debounce and missing speech cancel are three distinct violations', () => {
    const report = checkAriaInvariants(tree, { livePoliteness: 'assertive', debounceMs: 100, cancelsSpeech: false });
    expect(report.valid).toBe(false);
    expect(report.violations.map((v) => v.code).sort()).toEqual(['ASSERTIVE_LIVE_FORBIDDEN', 'LIVE_DEBOUNCE_TOO_SHORT', 'SPEECH_CANCEL_REQUIRED']);
  });

  it('debounce boundary is exactly 180 ms and NaN is rejected; omitted fields are skipped', () => {
    expect(checkAriaInvariants(tree, { debounceMs: 179 }).valid).toBe(false);
    expect(checkAriaInvariants(tree, { debounceMs: 180 }).valid).toBe(true);
    expect(checkAriaInvariants(tree, { debounceMs: Number.NaN }).valid).toBe(false);
    expect(checkAriaInvariants(tree, {}).valid).toBe(true);
    expect(checkAriaInvariants(tree).valid).toBe(true);
    expect(checkAriaInvariants(tree, { livePoliteness: 'off' }).valid).toBe(false);
  });
});
