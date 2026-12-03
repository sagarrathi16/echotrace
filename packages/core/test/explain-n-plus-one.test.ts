import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  HUNT3_CPUPROFILE_JSON,
  flattenTree,
  generateBugfixSpec,
  parseCpuProfile,
  parseStackTraceLog,
  repeatedCalls,
} from '@echotrace/core';
import type { CallTreeNode, TraceAnalysisResult } from '@echotrace/core';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

const analyse = async (src: string): Promise<TraceAnalysisResult> => (await run(src)).analysis;
const frames = (a: TraceAnalysisResult, name: string): CallTreeNode[] => flattenTree(a.rootNodes).filter((n) => n.name === name);
const sum = (nodes: readonly CallTreeNode[], key: 'loopTicks' | 'totalSteps'): number => nodes.reduce((s, n) => s + n[key], 0);

describe('N+1 explanations (the words a listener hears and the spec Kiro reads)', () => {
  it('repeatedCalls names the callee the N+1 parent repeats, with exact totals', async () => {
    const a = await analyse(HUNT1_RUN_A_SOURCE);
    const priceCart = frames(a, 'priceCart')[0]!;
    const calls = frames(a, 'findProduct');
    expect(calls).toHaveLength(6);
    expect(repeatedCalls(priceCart)).toEqual({
      name: 'findProduct',
      line: calls[0]!.line,
      count: 6,
      loopTicks: sum(calls, 'loopTicks'),
      steps: sum(calls, 'totalSteps'),
    });
    // A frame without repeated hotspot children has no N+1 group.
    expect(repeatedCalls(calls[0]!)).toBeNull();
  });

  it('the summary says which call is repeated and how much work the repeats cost', async () => {
    const a = await analyse(HUNT1_RUN_A_SOURCE);
    const ticks = sum(frames(a, 'findProduct'), 'loopTicks');
    expect(ticks).toBe(21); // 1 + 2 + ... + 6: each lookup scans one product further
    expect(a.diagnosticSummary).toBe(
      `Traced ${a.totalEvents} steps across depth 3. Hotspot: priceCart at line 11 calls findProduct 6 times, and every call runs its own loop (21 loop ticks in all).`,
    );
  });

  it('repeated calls without loops are described by their steps instead', async () => {
    const a = await analyse(`function leaf() { return 1; }
function lookup(k) { return leaf() + leaf() + k; }
function all() { let t = 0; t += lookup(1); t += lookup(2); t += lookup(3); t += lookup(4); return t; }
all();
`);
    expect(a.diagnosticSummary).toMatch(/Hotspot: all at line 3 calls lookup 4 times, and every call repeats the same work \(\d+ steps in all\)\.$/);
  });

  it('a plain hot loop keeps the loop-tick wording', async () => {
    const a = await analyse('function work() {\n  for (let i = 0; i < 12; i++) {}\n}\nwork();\n');
    expect(a.diagnosticSummary).toMatch(/Hotspot: work \(12 loop ticks\) at line 1\.$/);
  });

  it('the bugfix spec asks for the fix Run B really makes, and Run B satisfies it', async () => {
    const a = await analyse(HUNT1_RUN_A_SOURCE);
    const md = generateBugfixSpec(a);
    expect(md).toContain('It calls `findProduct` (line 4) 6 times, and those calls take 21 loop ticks');
    expect(md).toContain('SHALL make each `findProduct` call cheap');
    expect(md).toContain('the 21 loop ticks spent inside `findProduct` fall to near zero');
    // The old wording asked priceCart for fewer than 6 loop ticks, which the Map fix never does.
    expect(md).not.toContain('materially fewer than 6 loop ticks');
    expect(md).not.toContain('Related hotspot frames');

    const b = await analyse(HUNT1_RUN_B_SOURCE);
    expect(frames(b, 'priceCart')[0]!.loopTicks).toBe(6); // the parent still visits each item once
    expect(sum(frames(b, 'findProduct'), 'loopTicks')).toBe(0);
    expect(b.hotspotCount).toBe(0);
  });

  it('a plain hot loop keeps the fewer-loop-ticks expectation', async () => {
    const md = generateBugfixSpec(await analyse('function work() {\n  for (let i = 0; i < 12; i++) {}\n}\nwork();\n'));
    expect(md).toContain('SHALL complete with materially fewer than 12 loop ticks');
  });
});

describe('imported traces use their own units in the summary', () => {
  it('a .cpuprofile hotspot is counted in samples, not loop ticks', () => {
    const a = parseCpuProfile(HUNT3_CPUPROFILE_JSON);
    expect(a.diagnosticSummary).toMatch(/^Profiled \d+ samples across depth \d+\. Hotspot: findProduct \(\d+ samples\) at line \d+\.$/);
    expect(a.diagnosticSummary).not.toContain('loop ticks');
  });

  it('a repeated frame in a stack-trace log is counted in repeats', () => {
    const a = parseStackTraceLog('    at spiral (/app/a.js:2:10)\n'.repeat(9) + '    at main (/app/a.js:5:1)\n');
    expect(a.diagnosticSummary).toMatch(/Hotspot: spiral \(repeated 9 times\) at line 2\.$/);
  });
});
