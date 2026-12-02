import {
  DEFAULT_TRACE_LIMITS,
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  instrumentJavaScript,
  InstrumentSyntaxError,
  SourceTooLargeError,
  TS_HEALTHY_SOURCE,
} from '@echotrace/core';
import fc from 'fast-check';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

describe('instrumentor + tracer + analyzer', () => {
  it('traces functions, loops and builds a call tree', async () => {
    const r = await run(`function f(n){ for (let i=0;i<3;i++){ } return n; }\nf(1);`);
    expect(r.error).toBeNull();
    const kinds = new Set(r.events.map((e) => e.kind));
    expect(kinds).toEqual(new Set(['enter', 'exit', 'loopTick']));
    const main = r.analysis.rootNodes[0]!;
    expect(main.name).toBe('<main>');
    expect(main.children[0]!.name).toBe('f');
    expect(main.children[0]!.loopTicks).toBe(3);
    expect(main.children[0]!.line).toBe(1);
  });

  it('records zero loopTicks for commented-out and uncalled loops (REQ-01.3)', async () => {
    const r = await run(
      `function never(){ while(true){ } }\n// function c(){ for(;;){} }\n/* while(1){} */\nfunction alive(){ return 1; }\nalive();`,
    );
    expect(r.events.filter((e) => e.kind === 'loopTick')).toHaveLength(0);
    expect(r.analysis.haltedByLimit).toBe(false);
  });

  it('attaches exceptions once, to the innermost frame', async () => {
    const r = await run(`function inner(){ throw new Error('boom'); }\nfunction outer(){ inner(); }\nouter();`);
    expect(r.events.filter((e) => e.kind === 'throw')).toHaveLength(1);
    expect(r.analysis.hasException).toBe(true);
    expect(r.analysis.diagnosticSummary).toContain('boom');
    expect(r.error).toContain('boom');
  });

  it('halts while(true) at maxSteps with a terminal limit event', async () => {
    const r = await run(`while (true) {}`);
    expect(r.analysis.haltedByLimit).toBe(true);
    expect(r.analysis.totalEvents).toBeLessThanOrEqual(5000);
    expect(r.events.filter((e) => e.kind === 'limit')).toHaveLength(1);
    expect(r.analysis.diagnosticSummary).toMatch(/^Halted at step 5000: TraceLimitExceeded/);
  });

  it('cannot be swallowed by user try/catch', async () => {
    const r = await run(`function f(){ while(true){ try { f2(); } catch (e) { } } }\nfunction f2(){ }\nf();`);
    expect(r.analysis.haltedByLimit).toBe(true);
    const r2 = await run(`while(true){ try { } catch { } }`);
    expect(r2.analysis.haltedByLimit).toBe(true);
  });

  it('caps the nested tree depth so runaway recursion stays serializable, while maxDepth stays true', async () => {
    const r = await run(`function loop(n){ return loop(n+1); }\nloop(0);`);
    expect(r.analysis.haltedByLimit).toBe(true);
    expect(r.analysis.maxDepth).toBeGreaterThan(1000);
    expect(r.analysis.elidedFrames).toBeGreaterThan(0);
    // The nested tree must survive JSON round-tripping and structured-clone-like recursion.
    const json = JSON.stringify(r.analysis);
    expect(JSON.parse(json).rootNodes).toHaveLength(1);
    let depth = 0;
    let node = r.analysis.rootNodes[0]!;
    while (node.children[0]) {
      node = node.children[0];
      depth++;
    }
    expect(depth).toBeLessThan(256);
    expect(r.analysis.diagnosticSummary).toMatch(/at depth \d{4}/);
  });

  it('halts infinite recursion via the step guard', async () => {
    const r = await run(`function loop(n){ return loop(n+1); }\nloop(0);`, 'javascript', {
      limits: { ...DEFAULT_TRACE_LIMITS },
    });
    // JS stack overflow (RangeError) can land first; either way the run terminates and is bounded.
    expect(r.analysis.totalEvents).toBeLessThanOrEqual(5000);
    expect(r.analysis.haltedByLimit || r.analysis.hasException).toBe(true);
  });

  it('handles expression-bodied arrows, object literals and nested arrows', async () => {
    const r = await run(
      `const a = (x) => x + 1;\nconst b = (x) => ({ v: x });\nconst c = (x) => (y) => x + y;\nif (a(1) !== 2 || b(3).v !== 3 || c(1)(2) !== 3) throw new Error('semantics changed');`,
    );
    expect(r.error).toBeNull();
    expect(r.events.filter((e) => e.kind === 'enter').map((e) => e.name)).toContain('a');
  });

  it('handles empty blocks and nested arrow/call shapes without breaking syntax', async () => {
    const r = await run(`
const noop = () => {};
function empty() {}
class K { m() {} static s() {} get g() { return 1; } constructor() { this.v = 1; } }
const nested = (() => {}).constructor('return 1')();
for (const x of []) {}
while (false) {}
try {} catch {}
try { throw 1; } catch (e) {} finally {}
const curry = (a) => (b) => (c) => a + b + c;
const callAll = (...fns) => fns.map((f) => f());
noop(); empty(); new K().m(); K.s();
if (curry(1)(2)(3) !== 6 || callAll(() => 1, () => 2).length !== 2 || nested !== 1) throw new Error('semantics changed');
`);
    expect(r.error).toBeNull();
    expect(r.analysis.haltedByLimit).toBe(false);
  });

  it('handles single-statement loop bodies and keeps line numbers', async () => {
    const src = `let s = 0;\nfor (let i = 0; i < 4; i++) s += i;\nwhile (s > 100) s--;\ndo s++; while (s < 8);\nfunction g(){ return s; }\ng();`;
    const { code } = instrumentJavaScript(src);
    expect(code.split('\n')).toHaveLength(src.split('\n').length);
    const r = await run(src);
    expect(r.error).toBeNull();
    expect(r.events.filter((e) => e.kind === 'loopTick' && e.line === 2)).toHaveLength(4);
  });

  it('strips TypeScript types and traces TS', async () => {
    const r = await run(TS_HEALTHY_SOURCE, 'typescript');
    expect(r.error).toBeNull();
    const names = r.events.filter((e) => e.kind === 'enter').map((e) => e.name);
    expect(names).toContain('total');
    expect(names).toContain('add');
    // TS re-prints code (drops blank lines, reflows statements); source-map remapping keeps original lines honest.
    const totalNode = r.analysis.rootNodes[0]!.children[0]!;
    expect(totalNode.name).toBe('total');
    expect(totalNode.line).toBe(5);
    expect(totalNode.children[0]!.name).toBe('add');
    expect(totalNode.children[0]!.line).toBe(1);
    expect(r.events.find((e) => e.kind === 'loopTick')!.line).toBe(7);
  });

  it('rejects syntax errors and dynamic import without executing', async () => {
    await expect(run('function (')).rejects.toBeInstanceOf(InstrumentSyntaxError);
    await expect(run(`import('https://example.com/x.js')`)).rejects.toThrow(/Dynamic import/);
  });

  it('rejects oversize source', async () => {
    await expect(run('x'.repeat(131_073))).rejects.toBeInstanceOf(SourceTooLargeError);
  });

  it('Hunt 1 Run A is an N+1 hotspot and Run B is clean (real tracing, A/B contrast)', async () => {
    const a = await run(HUNT1_RUN_A_SOURCE);
    const b = await run(HUNT1_RUN_B_SOURCE);
    expect(a.error).toBeNull();
    expect(b.error).toBeNull();
    expect(a.analysis.hotspotCount).toBeGreaterThan(0);
    expect(b.analysis.hotspotCount).toBe(0);
    expect(b.analysis.totalEvents).toBeLessThan(a.analysis.totalEvents);
  });

  it('starter trace runs in under 100 ms (warm)', async () => {
    await run(HUNT1_RUN_A_SOURCE); // warm up
    const t0 = performance.now();
    const r = await run(HUNT1_RUN_A_SOURCE, 'javascript', { now: () => performance.now() });
    const elapsed = performance.now() - t0;
    expect(elapsed).toBeLessThan(100);
    expect(r.totalMs).toBeLessThan(100);
  });

  it('PBT-01: bounded termination for any loop depth/iteration count', async () => {
    await fc.assert(
      fc.asyncProperty(fc.integer({ min: 1, max: 4 }), fc.integer({ min: 0, max: 100_000 }), async (nesting, n) => {
        let src = 'let c = 0;\n';
        const vars = ['i', 'j', 'k', 'l'];
        for (let d = 0; d < nesting; d++) src += `for (let ${vars[d]} = 0; ${vars[d]} < ${n}; ${vars[d]}++) {\n`;
        src += 'c++;\n';
        for (let d = 0; d < nesting; d++) src += '}\n';
        const r = await run(src);
        expect(r.analysis.totalEvents).toBeLessThanOrEqual(5000);
        expect(r.events.length).toBeLessThanOrEqual(5001);
        if (r.analysis.totalEvents >= 5000) expect(r.analysis.haltedByLimit).toBe(true);
      }),
      { numRuns: 40 },
    );
  });

  it('core source never calls eval() or new Function()', () => {
    const dir = join(__dirname, '..', 'src');
    for (const file of readdirSync(dir)) {
      const text = readFileSync(join(dir, file), 'utf8')
        .split('\n')
        .filter((l) => !l.trim().startsWith('*') && !l.trim().startsWith('//') && !l.trim().startsWith('/*'))
        .join('\n');
      expect(text, file).not.toMatch(/\beval\s*\(/);
      expect(text, file).not.toMatch(/new\s+Function\s*\(/);
    }
  });
});
