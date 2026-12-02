import { HUNT3_CPUPROFILE_JSON, MAX_PROFILE_BYTES, MAX_TREE_NODES, checkAriaInvariants, flattenTree, parseCpuProfile, utf8ByteLength } from '@echotrace/core';
import { describe, expect, it } from 'vitest';
import { checkFileSize, importNote, ingestProfileText } from '../src/ingest';

/** A V8-shaped .cpuprofile with many nodes, long URLs, and most samples on one hot function. */
function bigCpuProfile(nodeCount: number, sampleCount: number): string {
  const nodes: unknown[] = [
    { id: 1, callFrame: { functionName: '(root)', scriptId: '0', url: '', lineNumber: -1, columnNumber: -1 }, hitCount: 0, children: [2] },
    { id: 2, callFrame: { functionName: 'checkout', scriptId: '1', url: 'file:///app/src/checkout.js', lineNumber: 9, columnNumber: 1 }, hitCount: 0, children: [3] },
    { id: 3, callFrame: { functionName: 'findProduct', scriptId: '1', url: 'file:///app/src/catalog.js', lineNumber: 41, columnNumber: 3 }, hitCount: 0, children: [] },
  ];
  const rootChildren: number[] = [];
  for (let i = 4; i <= nodeCount; i++) {
    rootChildren.push(i);
    nodes.push({
      id: i,
      callFrame: { functionName: `helper${i}`, scriptId: '2', url: `file:///app/node_modules/some-package/lib/module-number-${i}/index.js`, lineNumber: i % 500, columnNumber: 2 },
      hitCount: 0,
      children: [],
    });
  }
  (nodes[0] as { children: number[] }).children.push(...rootChildren);
  const samples: number[] = [];
  const timeDeltas: number[] = [];
  for (let s = 0; s < sampleCount; s++) {
    samples.push(s % 10 < 7 ? 3 : 4 + (s % Math.max(1, nodeCount - 3)));
    timeDeltas.push(1000 + (s % 7));
  }
  return JSON.stringify({ nodes, startTime: 0, endTime: sampleCount * 1000, samples, timeDeltas });
}

const NODE_LOG = [
  "TypeError: Cannot read properties of undefined (reading 'price')",
  '    at lineTotal (/app/cart.js:12:9)',
  '    at checkout (/app/cart.js:30:3)',
  '    at Object.<anonymous> (/app/index.js:4:1)',
].join('\n');

const PY_LOG = [
  'Traceback (most recent call last):',
  '  File "app.py", line 9, in <module>',
  '    run()',
  '  File "app.py", line 5, in run',
  '    helper()',
  '  File "app.py", line 2, in helper',
  '    raise ValueError("bad")',
  'ValueError: bad',
].join('\n');

const VITEST_LOG = [' FAIL  src/cart.test.ts > cart > totals', 'AssertionError: expected 3 to be 4', ' \u276F src/cart.test.ts:12:20', ' \u276F runTest node_modules/@vitest/runner/dist/index.js:100:5'].join('\n');

const PYTEST_LOG = [
  '_________________________ test_total ___________________________',
  'tests/test_cart.py:7: in test_total',
  '    assert total() == 4',
  'E   assert 3 == 4',
].join('\n');

describe('ingestProfileText: V8 .cpuprofile and size handling (REQ-06.1)', () => {
  it('parses a generated profile over 1 MB within the node cap and flags the dominant hotspot', () => {
    const text = bigCpuProfile(4000, 80_000);
    const bytes = utf8ByteLength(text);
    expect(bytes).toBeGreaterThan(1_000_000);
    expect(bytes).toBeLessThan(MAX_PROFILE_BYTES);

    const started = performance.now();
    const r = ingestProfileText(text);
    const elapsed = performance.now() - started;
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.kind).toBe('cpuprofile');
    expect(r.bytes).toBe(bytes);
    const all = flattenTree(r.analysis.rootNodes);
    expect(all.length).toBeLessThanOrEqual(MAX_TREE_NODES);
    expect(r.analysis.hotspotFrames.map((n) => n.name)).toContain('findProduct');
    expect(checkAriaInvariants(r.analysis.rootNodes).valid).toBe(true);
    expect(elapsed).toBeLessThan(5000);
  });

  it('caps a very wide profile at 5000 tree nodes and says so', () => {
    const text = bigCpuProfile(9000, 60_000);
    expect(utf8ByteLength(text)).toBeGreaterThan(1_000_000);
    const r = ingestProfileText(text);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(flattenTree(r.analysis.rootNodes).length).toBeLessThanOrEqual(MAX_TREE_NODES);
    expect(r.analysis.diagnosticSummary).toContain('truncated at 5000');
    expect(checkAriaInvariants(r.analysis.rootNodes).valid).toBe(true);
  });

  it('is deterministic: the same text always gives the same tree', () => {
    const text = bigCpuProfile(2000, 20_000);
    const a = ingestProfileText(text);
    const b = ingestProfileText(text);
    expect(a.ok && b.ok).toBe(true);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('parses the Hunt 3 recording identically to parseCpuProfile', () => {
    const r = ingestProfileText(HUNT3_CPUPROFILE_JSON);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.kind).toBe('cpuprofile');
    expect(JSON.stringify(r.analysis)).toBe(JSON.stringify(parseCpuProfile(HUNT3_CPUPROFILE_JSON)));
  });

  it('accepts input at exactly 5 MiB and rejects one byte more', () => {
    const base = '{"nodes":[{"id":1,"callFrame":{"functionName":"(root)"},"hitCount":1,"children":[]}],"pad":"';
    const tail = '"}';
    const fill = MAX_PROFILE_BYTES - utf8ByteLength(base) - utf8ByteLength(tail);
    const exact = base + 'x'.repeat(fill) + tail;
    expect(utf8ByteLength(exact)).toBe(MAX_PROFILE_BYTES);
    expect(ingestProfileText(exact).ok).toBe(true);

    const over = ingestProfileText(exact + ' ');
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.message).toMatch(/5 MiB/);
  });

  it('counts bytes, not characters, for the limit', () => {
    const multi = '\u00e9'.repeat(MAX_PROFILE_BYTES / 2 + 1); // 2 bytes each
    const r = ingestProfileText(multi);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toMatch(/limit/);
  });

  it('checkFileSize gates a file before it is read', () => {
    expect(checkFileSize(MAX_PROFILE_BYTES, 'a.cpuprofile')).toBeNull();
    expect(checkFileSize(MAX_PROFILE_BYTES + 1, 'a.cpuprofile')).toMatch(/a\.cpuprofile is 5,242,881 bytes/);
  });
});

describe('ingestProfileText: Chrome Trace JSON', () => {
  const events = [
    { ph: 'X', name: 'checkout', ts: 0, dur: 50_000, pid: 1, tid: 1 },
    { ph: 'X', name: 'findProduct', ts: 1000, dur: 40_000, pid: 1, tid: 1 },
    { ph: 'X', name: 'render', ts: 60_000, dur: 5000, pid: 1, tid: 1 },
  ];

  it('parses a bare event array', () => {
    const r = ingestProfileText(JSON.stringify(events));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.kind).toBe('chrometrace');
    expect(flattenTree(r.analysis.rootNodes).map((n) => n.name)).toEqual(expect.arrayContaining(['checkout', 'findProduct', 'render']));
  });

  it('parses a { traceEvents } wrapper', () => {
    const r = ingestProfileText(JSON.stringify({ traceEvents: events, displayTimeUnit: 'ms' }));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.kind).toBe('chrometrace');
  });

  it('parses ProfileChunk samples', () => {
    const chunk = {
      ph: 'P',
      name: 'ProfileChunk',
      ts: 0,
      pid: 1,
      tid: 1,
      args: {
        data: {
          cpuProfile: {
            nodes: [
              { id: 1, callFrame: { functionName: '(root)' } },
              { id: 2, parent: 1, callFrame: { functionName: 'hot', lineNumber: 4 } },
            ],
            samples: [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
          },
        },
      },
    };
    const r = ingestProfileText(JSON.stringify([chunk]));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.kind).toBe('chrometrace');
    expect(r.analysis.hotspotFrames.map((n) => n.name)).toContain('hot');
  });
});

describe('ingestProfileText: stack-trace logs', () => {
  it.each([
    ['Node', NODE_LOG, ['lineTotal']],
    ['Python', PY_LOG, ['helper']],
    ['Vitest', VITEST_LOG, ['runTest']],
    ['Pytest', PYTEST_LOG, ['test_total']],
  ])('parses a %s failure log', (_label, log, expectedNames) => {
    const r = ingestProfileText(log);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.kind).toBe('stacklog');
    expect(r.analysis.hasException).toBe(true);
    const names = flattenTree(r.analysis.rootNodes).map((n) => n.name);
    for (const n of expectedNames) expect(names.some((x) => x.includes(n)), n).toBe(true);
    expect(checkAriaInvariants(r.analysis.rootNodes).valid).toBe(true);
  });

  it('collapses runaway recursion into a hotspot', () => {
    const frames = Array.from({ length: 12 }, () => '    at spiral (/app/a.js:2:10)').join('\n');
    const r = ingestProfileText(`RangeError: Maximum call stack size exceeded\n${frames}\n    at Object.<anonymous> (/app/a.js:5:1)`);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.analysis.hotspotFrames.map((n) => n.name)).toContain('spiral');
  });

  it('falls back to the log reader when a log starts with "["', () => {
    const r = ingestProfileText(`[worker] unhandled\n${NODE_LOG}`);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.kind).toBe('stacklog');
  });
});

describe('ingestProfileText: malformed input becomes an error message, never an exception', () => {
  it.each([
    ['empty', ''],
    ['whitespace', '   \n\t '],
    ['malformed JSON', '{"nodes": [1, 2,'],
    ['JSON that is not a profile', '{"hello":"world"}'],
    ['a JSON array that is not a trace', '[1,2,3]'],
    ['a profile with no nodes', '{"nodes":[]}'],
    ['plain prose', 'hello world\nnothing to see here'],
    ['a primitive JSON value', '42'],
  ])('%s', (_label, text) => {
    const r = ingestProfileText(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message.length).toBeGreaterThan(5);
  });

  it('never evaluates input: code-looking text is just rejected', () => {
    const marker = '__ingest_eval_probe__';
    const g = globalThis as Record<string, unknown>;
    delete g[marker];
    const r = ingestProfileText(`{"nodes":[{"id":1,"callFrame":{"functionName":"(root)"},"x":(globalThis.${marker}=1)}]}`);
    expect(r.ok).toBe(false);
    expect(g[marker]).toBeUndefined();
  });
});

describe('importNote', () => {
  it('explains why the source highlight is off for each imported kind', () => {
    expect(importNote('stacklog')).toContain('stack-trace log');
    expect(importNote('chrometrace')).toContain('Chrome Trace');
    expect(importNote('cpuprofile')).toContain('V8 profile');
    for (const k of ['stacklog', 'chrometrace', 'cpuprofile'] as const) expect(importNote(k)).toContain('highlight is off');
  });
});
