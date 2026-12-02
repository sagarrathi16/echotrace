import type { TraceAnalysisResult } from '@echotrace/core';
import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  diffTraces,
  generateBugfixSpec,
  parseStackTraceLog,
} from '@echotrace/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

const HEADINGS = ['Current Behavior (Defect)', 'Expected Behavior (Correct)', 'Unchanged Behavior (Regression Prevention)'];

/** Kiro bugfix.md uses `###` sub-headings under `## Bug Analysis`; accept `##` or `###`. */
function expectBugfixShape(md: string): void {
  for (const h of HEADINGS) expect(md, h).toMatch(new RegExp(`^#{2,3} ${h.replace(/[()]/g, '\\$&')}$`, 'm'));
  expect(md).toContain('SHALL CONTINUE TO');
  expect(md).toMatch(/^# Bugfix Requirements Document: [a-z0-9-]+$/m);
  const idx = HEADINGS.map((h) => md.indexOf(h));
  expect(idx[0]).toBeLessThan(idx[1]!);
  expect(idx[1]).toBeLessThan(idx[2]!);
}

const analyse = async (src: string): Promise<TraceAnalysisResult> => (await run(src)).analysis;
const loopProgram = (n: number): string => `function work(){ for (let i = 0; i < ${n}; i++) {} }\nwork();`;

describe('diffTraces', () => {
  it('is exact and deterministic for the real N+1 hunt', async () => {
    const a = await analyse(HUNT1_RUN_A_SOURCE);
    const b = await analyse(HUNT1_RUN_B_SOURCE);
    const d = diffTraces(a, b);
    expect(d.stepDelta).toBe(b.totalEvents - a.totalEvents);
    expect(d.stepDeltaPct).toBe(Math.round((d.stepDelta / a.totalEvents) * 1000) / 10);
    expect(d.hotspotDelta).toBe(b.hotspotCount - a.hotspotCount);
    expect(d.maxDepthDelta).toBe(b.maxDepth - a.maxDepth);
    expect(d.depthDelta).toBe(d.maxDepthDelta);
    expect(d.haltedResolved).toBe(false);
    expect(d.summary).toBe(`Steps ${a.totalEvents} -> ${b.totalEvents} (${d.stepDelta}, ${d.stepDeltaPct}%); hotspots ${a.hotspotCount} -> ${b.hotspotCount}; max depth ${a.maxDepth} -> ${b.maxDepth}.`);
    expect(diffTraces(a, b)).toEqual(d);
  });

  it('reports 0% when the baseline has no steps', async () => {
    const empty: TraceAnalysisResult = {
      language: 'javascript',
      totalEvents: 0,
      maxDepth: 0,
      hotspotCount: 0,
      haltedByLimit: false,
      hasException: false,
      rootNodes: [],
      hotspotFrames: [],
      diagnosticSummary: '',
    };
    const d = diffTraces(empty, await analyse(loopProgram(3)));
    expect(d.stepDeltaPct).toBe(0);
    expect(d.stepDelta).toBeGreaterThan(0);
    expect(d.summary).toMatch(/^Steps 0 -> \d+ \(\+\d+, 0%\)/);
  });

  it('detects a resolved halt and an introduced halt', async () => {
    const halted = await analyse('while (true) {}');
    const fine = await analyse(loopProgram(3));
    const fixed = diffTraces(halted, fine);
    expect(fixed.haltedResolved).toBe(true);
    expect(fixed.haltDelta).toBe(-1);
    expect(fixed.summary).toContain('halt resolved');
    const broke = diffTraces(fine, halted);
    expect(broke.haltedResolved).toBe(false);
    expect(broke.haltDelta).toBe(1);
    expect(broke.summary).toContain('new halt introduced');
    const same = diffTraces(halted, halted);
    expect(same.haltDelta).toBe(0);
    expect(same.haltedResolved).toBe(false);
  });

  it('PBT-08: deltas are exact and antisymmetric for any pair of real traces', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 60 }), fc.integer({ min: 0, max: 60 }), async (na, nb) => {
        const a = await analyse(loopProgram(na));
        const b = await analyse(loopProgram(nb));
        const ab = diffTraces(a, b);
        const ba = diffTraces(b, a);
        expect(ab.stepDelta).toBe(b.totalEvents - a.totalEvents);
        expect(ab.stepDelta).toBe(nb - na);
        expect(ab.hotspotDelta).toBe(b.hotspotCount - a.hotspotCount);
        expect(ab.maxDepthDelta).toBe(b.maxDepth - a.maxDepth);
        // `===` (not Object.is) so that 0 and -0 compare equal when both traces are identical.
        expect(ba.stepDelta === -ab.stepDelta).toBe(true);
        expect(ba.hotspotDelta === -ab.hotspotDelta).toBe(true);
        expect(ba.maxDepthDelta === -ab.maxDepthDelta).toBe(true);
        expect(diffTraces(a, a).stepDelta).toBe(0);
      }),
      { numRuns: 30 },
    );
  });
});

describe('generateBugfixSpec', () => {
  it('anchors a hotspot defect to exact observed metrics', async () => {
    const a = await analyse(HUNT1_RUN_A_SOURCE);
    const top = [...a.hotspotFrames].sort((x, y) => y.loopTicks - x.loopTicks || y.totalSteps - x.totalSteps)[0]!;
    const md = generateBugfixSpec(a, 'Cart N+1 lookup');
    expectBugfixShape(md);
    expect(md).toContain('# Bugfix Requirements Document: cart-n-1-lookup');
    expect(md).toContain(`\`${top.name}\` runs (line ${top.line}, depth ${top.depth})`);
    expect(md).toContain(`${top.loopTicks} loop ticks and ${top.totalSteps} total steps`);
    expect(md).toContain(`${a.hotspotCount} hotspot frame(s), ${a.totalEvents} steps overall`);
    expect(md).toContain(a.diagnosticSummary);
  });

  it('anchors an exception to its frame, line and message', async () => {
    const a = await analyse("function inner(){\n  throw new Error('boom');\n}\ninner();");
    const md = generateBugfixSpec(a);
    expectBugfixShape(md);
    const thrown = a.rootNodes[0]!.children[0]!;
    expect(thrown.exception).toContain('boom');
    expect(md).toContain(`\`inner\` runs (line ${thrown.line}) THEN the system throws "Error: boom"`);
  });

  it('anchors a limit halt to the step count', async () => {
    const a = await analyse('while (true) {}');
    const md = generateBugfixSpec(a);
    expectBugfixShape(md);
    expect(md).toContain('TraceLimitExceeded');
    expect(md).toContain(`after ${a.totalEvents} steps`);
    expect(md).toContain('bounded base case');
  });

  it('covers a hotspot, an exception and a halt in one document', async () => {
    const a = await analyse(`function slow(){ for (let i = 0; i < 20; i++) {} }\nfunction bad(){ throw new Error('late'); }\ntry { slow(); bad(); } catch (e) { throw e; }`);
    expect(a.hotspotCount).toBeGreaterThan(0);
    expect(a.hasException).toBe(true);
    const md = generateBugfixSpec(a);
    expectBugfixShape(md);
    expect(md).toContain('`slow`');
    expect(md).toContain('"Error: late"');
  });

  it('works for importer output (stack log)', () => {
    const a = parseStackTraceLog('RangeError: Maximum call stack size exceeded\n' + '    at spiral (/a.js:2:10)\n'.repeat(10) + '    at main (/a.js:5:1)');
    const md = generateBugfixSpec(a, 'spiral');
    expectBugfixShape(md);
    expect(md).toContain('10 loop ticks');
  });

  it('a defect-free trace still yields a valid three-block document', async () => {
    const a = await analyse(HUNT1_RUN_B_SOURCE);
    const md = generateBugfixSpec(a);
    expectBugfixShape(md);
    expect(md).toContain('no defect was observed');
    expect(md).toContain(`${a.totalEvents} steps, max depth ${a.maxDepth}`);
  });

  it('PBT-08: any defective trace produces all three headings and SHALL CONTINUE TO', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom('loop', 'throw', 'halt', 'recursion'),
        fc.integer({ min: 8, max: 400 }),
        fc.stringMatching(/^[a-z][a-z0-9 -]{0,20}$/),
        async (kind, n, slug) => {
          const src =
            kind === 'loop'
              ? loopProgram(n)
              : kind === 'throw'
                ? `function f(){ throw new Error('e${n}'); }\nf();`
                : kind === 'halt'
                  ? 'while (true) {}'
                  : `function r(k){ return r(k + 1); }\nr(${n});`;
          const a = await analyse(src);
          expect(a.hotspotCount > 0 || a.hasException || a.haltedByLimit).toBe(true);
          expectBugfixShape(generateBugfixSpec(a, slug));
          expectBugfixShape(generateBugfixSpec(a));
        },
      ),
      { numRuns: 40 },
    );
  });
});
