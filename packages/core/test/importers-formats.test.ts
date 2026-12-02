import type { CallTreeNode, TraceAnalysisResult } from '@echotrace/core';
import {
  MAX_STACK_LOG_LINES,
  MAX_TREE_NODES,
  ProfileParseError,
  checkAriaInvariants,
  parseChromeTrace,
  parseCpuProfile,
  parseStackTraceLog,
} from '@echotrace/core';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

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

const chain = (r: TraceAnalysisResult): string[] => {
  const names: string[] = [];
  let n: CallTreeNode | undefined = r.rootNodes[0];
  while (n) {
    names.push(n.name);
    n = n.children[0];
  }
  return names;
};

describe('parseStackTraceLog: Node', () => {
  const log = [
    "TypeError: Cannot read properties of undefined (reading 'price')",
    '    at lineTotal (/app/checkout.js:12:20)',
    '    at checkout (/app/checkout.js:20:5)',
    '    at Object.<anonymous> (/app/checkout.js:30:1)',
    '    at Module._compile (node:internal/modules/cjs/loader:1554:14)',
  ].join('\n');

  it('orders frames outermost first and puts the exception on the innermost frame', () => {
    const r = parseStackTraceLog(log);
    expect(r.language).toBe('javascript');
    expect(chain(r)).toEqual(['Module._compile', 'Object.<anonymous>', 'checkout', 'lineTotal']);
    const inner = flat(r.rootNodes).at(-1)!;
    expect(inner.name).toBe('lineTotal');
    expect(inner.line).toBe(12);
    expect(inner.depth).toBe(4);
    expect(inner.exception).toBe("TypeError: Cannot read properties of undefined (reading 'price')");
    expect(r.hasException).toBe(true);
    expect(r.totalEvents).toBe(4);
    expect(r.diagnosticSummary).toContain('lineTotal');
    expect(r.diagnosticSummary).toMatch(/after 4 frames/);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });

  it('collapses repeated recursion frames into loopTicks and flags the hotspot', () => {
    const frames = Array.from({ length: 10 }, () => '    at spiral (/app/a.js:2:10)').join('\n');
    const r = parseStackTraceLog(`RangeError: Maximum call stack size exceeded\n${frames}\n    at Object.<anonymous> (/app/a.js:5:1)`);
    expect(chain(r)).toEqual(['Object.<anonymous>', 'spiral']);
    const spiral = r.rootNodes[0]!.children[0]!;
    expect(spiral.loopTicks).toBe(10);
    expect(spiral.isHotspot).toBe(true);
    expect(spiral.exception).toMatch(/^RangeError/);
    expect(r.hotspotCount).toBe(1);
  });

  it('handles anonymous frames, async frames and Windows paths', () => {
    const r = parseStackTraceLog(
      ['Error: boom', '    at async run (C:\\proj\\a.ts:7:3)', '    at C:\\proj\\a.ts:15:9', '    at new Widget (C:\\proj\\w.ts:3:1)'].join('\n'),
    );
    expect(chain(r)).toEqual(['new Widget', '(anonymous)', 'run']);
    expect(flat(r.rootNodes).at(-1)!.line).toBe(7);
  });
});

describe('parseStackTraceLog: Python', () => {
  const log = [
    'Traceback (most recent call last):',
    '  File "/app/main.py", line 10, in <module>',
    '    run()',
    '  File "/app/main.py", line 6, in run',
    '    helper(3)',
    '  File "/app/main.py", line 2, in helper',
    '    return 1 / 0',
    'ZeroDivisionError: division by zero',
  ].join('\n');

  it('keeps Python order (outermost first) and attaches the final exception', () => {
    const r = parseStackTraceLog(log);
    expect(r.language).toBe('python');
    expect(chain(r)).toEqual(['<module>', 'run', 'helper']);
    expect(flat(r.rootNodes).at(-1)!.exception).toBe('ZeroDivisionError: division by zero');
    expect(flat(r.rootNodes).at(-1)!.line).toBe(2);
  });

  it('turns "[Previous line repeated N more times]" into loopTicks', () => {
    const r = parseStackTraceLog(
      [
        'Traceback (most recent call last):',
        '  File "spiral.py", line 5, in <module>',
        '    loop(0)',
        '  File "spiral.py", line 2, in loop',
        '    return loop(n + 1)',
        '  [Previous line repeated 996 more times]',
        'RecursionError: maximum recursion depth exceeded',
      ].join('\n'),
    );
    const loop = flat(r.rootNodes).find((n) => n.name === 'loop')!;
    expect(loop.loopTicks).toBe(997);
    expect(loop.isHotspot).toBe(true);
    expect(loop.exception).toMatch(/^RecursionError/);
    expect(r.totalEvents).toBe(998);
  });

  it('creates one root per traceback', () => {
    const one = ['Traceback (most recent call last):', '  File "a.py", line 1, in f', '    x', 'ValueError: one'].join('\n');
    const two = ['Traceback (most recent call last):', '  File "b.py", line 4, in g', '    y', 'KeyError: two'].join('\n');
    const r = parseStackTraceLog(`${one}\n\nDuring handling of the above exception, another exception occurred:\n\n${two}`);
    expect(r.rootNodes.map((n) => n.name)).toEqual(['f', 'g']);
    expect(r.rootNodes.map((n) => n.exception)).toEqual(['ValueError: one', 'KeyError: two']);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });
});

describe('parseStackTraceLog: Vitest and Pytest', () => {
  it('parses a Vitest failure (innermost frame first)', () => {
    const r = parseStackTraceLog(
      [' FAIL  src/cart.test.ts > cart > totals', 'AssertionError: expected 3 to be 4', ' \u276F src/cart.test.ts:12:20', ' \u276F runTest node_modules/@vitest/runner/dist/index.js:100:5'].join('\n'),
    );
    expect(chain(r)).toEqual(['runTest', '(anonymous)']);
    const inner = flat(r.rootNodes).at(-1)!;
    expect(inner.line).toBe(12);
    expect(inner.exception).toBe('AssertionError: expected 3 to be 4');
  });

  it('parses a Pytest failure that only prints the final location line', () => {
    const r = parseStackTraceLog(
      [
        '=========================== FAILURES ===========================',
        '_________________________ test_total ___________________________',
        '',
        '    def test_total():',
        '>       assert total([1, 2]) == 4',
        'E       assert 3 == 4',
        'E        +  where 3 = total([1, 2])',
        '',
        'tests/test_cart.py:8: AssertionError',
      ].join('\n'),
    );
    expect(r.language).toBe('python');
    expect(chain(r)).toEqual(['test_total']);
    const node = r.rootNodes[0]!;
    expect(node.line).toBe(8);
    expect(node.exception).toBe('assert 3 == 4');
  });

  it('parses a Pytest traceback with "in fn" frames', () => {
    const r = parseStackTraceLog(
      [
        '_________________________ test_total ___________________________',
        'tests/test_cart.py:8: in test_total',
        '    assert total([1, 2]) == 4',
        'cart.py:3: in total',
        '    return compute(xs)',
        'E   ZeroDivisionError: division by zero',
      ].join('\n'),
    );
    expect(chain(r)).toEqual(['test_total', 'total']);
    expect(flat(r.rootNodes).at(-1)!.exception).toBe('ZeroDivisionError: division by zero');
  });
});

describe('parseStackTraceLog: limits and errors', () => {
  it('rejects empty, unrecognised and oversize logs', () => {
    expect(() => parseStackTraceLog('')).toThrow(ProfileParseError);
    expect(() => parseStackTraceLog('   \n  ')).toThrow(/empty/);
    expect(() => parseStackTraceLog('hello world\nnothing to see')).toThrow(/No stack frames/);
    expect(() => parseStackTraceLog('x'.repeat(50), 10)).toThrow(/maxProfileBytes/);
  });

  it('reads at most MAX_STACK_LOG_LINES lines and folds frames deeper than the tree depth cap', () => {
    const lines = ['Error: deep', ...Array.from({ length: 5000 }, (_, i) => `    at fn${i} (/a.js:${i + 1}:1)`)];
    const r = parseStackTraceLog(lines.join('\n'));
    expect(MAX_STACK_LOG_LINES).toBe(1000);
    expect(r.totalEvents).toBeLessThanOrEqual(MAX_STACK_LOG_LINES);
    expect(flat(r.rootNodes).length).toBeLessThanOrEqual(256);
    expect(r.elidedFrames).toBeGreaterThan(0);
    expect(r.maxDepth).toBeGreaterThan(256);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });

  it('never evaluates input and terminates on pathological lines', () => {
    const evil = ['Error: x', `    at ${'('.repeat(400)} ${':1'.repeat(200)}`, `File "${'a'.repeat(400)}`, '_'.repeat(400), 'E'.repeat(400)].join('\n');
    const start = Date.now();
    try {
      parseStackTraceLog(evil);
    } catch (err) {
      expect(err).toBeInstanceOf(ProfileParseError); // the only acceptable failure mode
    }
    expect(Date.now() - start).toBeLessThan(500);
    expect(() => parseStackTraceLog('    at eval (eval at <anonymous> (a.js:1:1), <anonymous>:1:1)\nError: e')).not.toThrow();
  });
});

describe('parseChromeTrace', () => {
  const chunk = (nodes: unknown[], samples: number[]) => ({
    ph: 'P',
    name: 'ProfileChunk',
    pid: 1,
    tid: 1,
    ts: 1,
    args: { data: { cpuProfile: { nodes, samples } } },
  });

  it('builds the tree from ProfileChunk samples (parent links) and flags the dominant frame', () => {
    const trace = {
      traceEvents: [
        chunk(
          [
            { id: 1, callFrame: { functionName: '(root)', lineNumber: -1 } },
            { id: 2, parent: 1, callFrame: { functionName: 'checkout', lineNumber: 9 } },
          ],
          [2],
        ),
        chunk([{ id: 3, parent: 2, callFrame: { functionName: 'findProduct', lineNumber: 3 } }], [3, 3, 3, 3, 3, 3, 3]),
      ],
    };
    const r = parseChromeTrace(JSON.stringify(trace));
    expect(chain(r)).toEqual(['(root)', 'checkout', 'findProduct']);
    expect(r.rootNodes[0]!.children[0]!.line).toBe(10);
    expect(r.totalEvents).toBe(8);
    expect(r.hotspotFrames.map((n) => n.name)).toEqual(['findProduct']);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });

  it('builds nesting from X duration events and ranks self time', () => {
    const events = [
      { ph: 'X', name: 'main', ts: 0, dur: 100_000, pid: 1, tid: 1 },
      { ph: 'X', name: 'lookup', ts: 1_000, dur: 60_000, pid: 1, tid: 1 },
      { ph: 'X', name: 'format', ts: 70_000, dur: 10_000, pid: 1, tid: 1 },
    ];
    const r = parseChromeTrace(JSON.stringify(events));
    const main = r.rootNodes[0]!.children[0]!;
    expect(r.rootNodes[0]!.name).toBe('(trace)');
    expect(main.name).toBe('main');
    expect(main.children.map((c) => c.name)).toEqual(['lookup', 'format']);
    expect(main.children[0]!.selfSteps).toBe(60);
    expect(r.hotspotFrames.map((n) => n.name).sort()).toEqual(['lookup', 'main']);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });

  it('pairs B/E events per thread', () => {
    const events = [
      { ph: 'B', name: 'outer', ts: 0, pid: 1, tid: 2 },
      { ph: 'B', name: 'inner', ts: 10, pid: 1, tid: 2 },
      { ph: 'E', ts: 20_010, pid: 1, tid: 2 },
      { ph: 'E', ts: 50_000, pid: 1, tid: 2 },
    ];
    const r = parseChromeTrace(JSON.stringify({ traceEvents: events }));
    expect(chain(r)).toEqual(['(trace)', 'outer', 'inner']);
  });

  it('is reachable through parseCpuProfile and rejects unusable input', () => {
    const events = [{ ph: 'X', name: 'a', ts: 0, dur: 5_000, pid: 1, tid: 1 }];
    expect(parseCpuProfile(JSON.stringify(events)).rootNodes[0]!.name).toBe('(trace)');
    expect(() => parseChromeTrace('[]')).toThrow(/no events/);
    expect(() => parseChromeTrace('[{"foo":1}]')).toThrow(/no ProfileChunk samples or duration/);
    expect(() => parseChromeTrace('{"nodes":[]}')).toThrow(/Not Chrome Trace/);
    expect(() => parseChromeTrace('{nope')).toThrow(/Invalid JSON/);
    expect(() => parseChromeTrace(JSON.stringify(events), 5)).toThrow(/maxProfileBytes/);
  });

  it('caps the tree at maxNodes and reports truncation', () => {
    const events = Array.from({ length: 50 }, (_, i) => ({ ph: 'X', name: `f${i}`, ts: i * 100, dur: 50, pid: 1, tid: 1 }));
    const r = parseChromeTrace(JSON.stringify(events), 1_000_000, 10);
    expect(flat(r.rootNodes)).toHaveLength(10);
    expect(r.diagnosticSummary).toContain('truncated at 10 nodes');
  });
});

describe('PBT-07 (REQ-06.1): bounded deterministic parse of any profile or log', () => {
  const countNodes = (r: TraceAnalysisResult): number => flat(r.rootNodes).length;

  it('stack logs of 1..1000 frames in any supported style stay <= 5000 nodes, valid, deterministic', () => {
    const style = fc.constantFrom('node', 'python', 'pytest', 'vitest');
    fc.assert(
      fc.property(style, fc.integer({ min: 1, max: 1000 }), fc.integer({ min: 1, max: 40 }), (kind, frames, distinct) => {
        const body: string[] = [];
        for (let i = 0; i < frames; i++) {
          const name = `fn${i % distinct}`;
          const line = (i % 90) + 1;
          if (kind === 'node') body.push(`    at ${name} (/app/m${i % 3}.js:${line}:1)`);
          else if (kind === 'python') body.push(`  File "m.py", line ${line}, in ${name}`, '    pass');
          else if (kind === 'pytest') body.push(`tests/t.py:${line}: in ${name}`);
          else body.push(` \u276F ${name} src/m.ts:${line}:1`);
        }
        const head = kind === 'node' ? 'Error: generated' : kind === 'python' ? 'Traceback (most recent call last):' : '';
        const tail = kind === 'python' ? '\nValueError: generated' : kind === 'pytest' ? '\nE   AssertionError: generated' : '';
        const text = `${head}\n${body.join('\n')}${tail}`;
        const a = parseStackTraceLog(text);
        const b = parseStackTraceLog(text);
        expect(JSON.stringify(a)).toBe(JSON.stringify(b));
        expect(countNodes(a)).toBeLessThanOrEqual(MAX_TREE_NODES);
        expect(a.totalEvents).toBeLessThanOrEqual(frames);
        expect(a.totalEvents).toBeGreaterThan(0);
        expect(checkAriaInvariants(a.rootNodes).valid).toBe(true);
      }),
      { numRuns: 60 },
    );
  });

  it('Chrome Trace duration events of any size stay <= 5000 nodes with valid ARIA', () => {
    fc.assert(
      fc.property(
        fc.array(fc.record({ start: fc.integer({ min: 0, max: 1_000_000 }), dur: fc.integer({ min: 0, max: 200_000 }), name: fc.integer({ min: 0, max: 9 }) }), {
          minLength: 1,
          maxLength: 6_000,
        }),
        (spans) => {
          const events = spans.map((s) => ({ ph: 'X', name: `f${s.name}`, ts: s.start, dur: s.dur, pid: 1, tid: 1 }));
          const r = parseChromeTrace(JSON.stringify({ traceEvents: events }));
          expect(countNodes(r)).toBeLessThanOrEqual(MAX_TREE_NODES);
          expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
        },
      ),
      { numRuns: 12 },
    );
  });
});
