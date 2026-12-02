import { computePulseDensity, sonifyAnalysis } from '@echotrace/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

describe('PBT-01: bounded termination (REQ-02.2)', () => {
  it('any loop nesting and iteration count halts at <= 5000 steps with exactly one terminal limit event', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 4 }), fc.integer({ min: 0, max: 100_000 }), async (nesting, n) => {
        const vars = ['i', 'j', 'k', 'l'];
        let src = 'let c = 0;\n';
        for (let d = 0; d < nesting; d++) src += `for (let ${vars[d]} = 0; ${vars[d]} < ${n}; ${vars[d]}++) {\n`;
        src += 'c++;\n';
        for (let d = 0; d < nesting; d++) src += '}\n';
        const r = await run(src);
        const limitEvents = r.events.filter((e) => e.kind === 'limit');
        expect(r.analysis.totalEvents).toBeLessThanOrEqual(5000);
        expect(r.events.length).toBeLessThanOrEqual(5001);
        if (r.analysis.haltedByLimit) {
          expect(limitEvents).toHaveLength(1);
          expect(r.analysis.totalEvents).toBe(5000);
        } else {
          expect(limitEvents).toHaveLength(0);
        }
        // Whenever the program needs more than the budget, it must be halted.
        const needed = n ** nesting;
        if (needed + 2 > 5000 && Number.isFinite(needed)) expect(r.analysis.haltedByLimit).toBe(true);
      }),
      { numRuns: 60 },
    );
  });

  it('recursion of any depth also terminates inside the budget', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 100_000 }), async (n) => {
        const r = await run(`function down(k){ return k <= 0 ? 0 : down(k - 1); }\ndown(${n});`);
        expect(r.analysis.totalEvents).toBeLessThanOrEqual(5000);
        expect(r.events.filter((e) => e.kind === 'limit').length).toBeLessThanOrEqual(1);
      }),
      { numRuns: 25 },
    );
  });
});

describe('PBT-04: zero dead-code loop ticks (REQ-01.3)', () => {
  const dead = [
    (i: number) => `// function commented${i}(){ for(;;){} }`,
    (i: number) => `/* while(true){ ${i} } */`,
    (i: number) => `function uncalled${i}(){ for (let a = 0; a < 9; a++) {} while (true) {} do {} while (true); }`,
    (i: number) => `const arrow${i} = () => { for (const x of [1, 2, 3]) {} };`,
    (i: number) => `if (false) { for (;;) {} } const marker${i} = 1;`,
    (i: number) => `function afterReturn${i}(){ return ${i}; for (;;) {} }\nafterReturn${i}();`,
    (i: number) => `const text${i} = "for (;;) { while (true) {} }";`,
    (i: number) => `const tpl${i} = \`do { } while (true)\`;`,
    (i: number) => `class K${i} { never(){ for (;;) {} } }`,
  ];

  it('unreachable, uncalled and commented loops never emit a loopTick', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(fc.nat({ max: dead.length - 1 }), { minLength: 1, maxLength: 12 }), async (picks) => {
        const src = picks.map((p, i) => (dead[p] as (n: number) => string)(i)).join('\n');
        const r = await run(src);
        expect(r.error).toBeNull();
        expect(r.events.filter((e) => e.kind === 'loopTick')).toHaveLength(0);
        const ticks = (n: { loopTicks: number; children: unknown[] }): number =>
          n.loopTicks + (n.children as Array<{ loopTicks: number; children: unknown[] }>).reduce((s, c) => s + ticks(c), 0);
        expect(r.analysis.rootNodes.reduce((s, n) => s + ticks(n), 0)).toBe(0);
        expect(r.analysis.haltedByLimit).toBe(false);
      }),
      { numRuns: 60 },
    );
  });

  it('a live loop in the same file still ticks exactly its executed iterations', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 0, max: 40 }), async (n) => {
        const r = await run(`function never(){ while(true){} }\n// for(;;){}\nfunction live(){ for (let i = 0; i < ${n}; i++) {} }\nlive();`);
        expect(r.events.filter((e) => e.kind === 'loopTick')).toHaveLength(n);
      }),
      { numRuns: 25 },
    );
  });
});

describe('editing a loop bound scales steps and pulses proportionally (12 -> 4)', () => {
  const program = (n: number): string => `function work(n){ for (let i = 0; i < n; i++) {} }\nwork(${n});`;

  async function analyse(n: number) {
    const r = await run(program(n));
    const work = r.analysis.rootNodes[0]!.children[0]!;
    const cue = sonifyAnalysis(r.analysis).cues.find((c) => c.nodeId === work.id)!;
    return { r, work, cue };
  }

  it('bound 12 is a sawtooth hotspot (5 pulses at 10 Hz); bound 4 is one soft sine pluck', async () => {
    const hot = await analyse(12);
    const calm = await analyse(4);
    expect(hot.work.loopTicks).toBe(12);
    expect(hot.work.isHotspot).toBe(true);
    expect(hot.cue.timbre).toBe('sawtooth');
    expect(hot.cue.pulseCount).toBe(5);
    expect(hot.cue.pulseRateHz).toBe(10);
    expect(calm.work.loopTicks).toBe(4);
    expect(calm.work.isHotspot).toBe(false);
    expect(calm.cue.timbre).toBe('sine');
    expect(calm.cue.pulseCount).toBe(1);
    expect(calm.cue.gain).toBeLessThanOrEqual(0.12);
    // Each removed iteration removes exactly one counted step.
    expect(hot.r.analysis.totalEvents - calm.r.analysis.totalEvents).toBe(12 - 4);
  });

  it('for any bound n: ticks === n, steps grow by 1 per iteration, hotspot flips at 8, pulses never decrease', async () => {
    const base = (await run(program(0))).analysis.totalEvents;
    let prevPulses = 0;
    for (let n = 0; n <= 40; n++) {
      const { r, work, cue } = await analyse(n);
      expect(work.loopTicks).toBe(n);
      expect(r.analysis.totalEvents).toBe(base + n);
      expect(work.isHotspot).toBe(n >= 8);
      const expected = n >= 8 ? computePulseDensity(n).pulseCount : 1;
      expect(cue.pulseCount).toBe(expected);
      expect(cue.pulseCount).toBeGreaterThanOrEqual(prevPulses);
      prevPulses = cue.pulseCount;
    }
  });
});
