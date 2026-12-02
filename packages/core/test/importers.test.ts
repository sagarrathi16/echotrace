import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { MAX_TREE_NODES, ProfileParseError, checkAriaInvariants, parseCpuProfile } from '@echotrace/core';

const fixture = readFileSync(join(__dirname, 'fixtures', 'slow-checkout.cpuprofile'), 'utf8');

describe('parseCpuProfile', () => {
  it('parses a real node --cpu-prof profile and flags the dominant frame', () => {
    const r = parseCpuProfile(fixture);
    expect(r.rootNodes).toHaveLength(1);
    expect(r.totalEvents).toBeGreaterThan(100);
    const hot = r.hotspotFrames.map((n) => n.name);
    expect(hot).toContain('findProduct');
    expect(r.diagnosticSummary).toContain('findProduct');
    expect(r.diagnosticSummary).toMatch(/^Profiled \d+ samples/);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
  });

  it('builds a multi-frame tree with correct depth and rolled-up totals', () => {
    const profile = {
      nodes: [
        { id: 1, callFrame: { functionName: '(root)', lineNumber: -1 }, children: [2] },
        { id: 2, callFrame: { functionName: 'checkout', lineNumber: 9 }, children: [3, 4] },
        { id: 3, callFrame: { functionName: 'lookup', lineNumber: 2 }, children: [] },
        { id: 4, callFrame: { functionName: 'format', lineNumber: 5 }, children: [] },
      ],
      samples: [3, 3, 3, 3, 3, 3, 3, 4, 2],
      timeDeltas: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    };
    const r = parseCpuProfile(JSON.stringify(profile));
    const checkout = r.rootNodes[0]!.children[0]!;
    expect(checkout.name).toBe('checkout');
    expect(checkout.depth).toBe(2);
    expect(checkout.line).toBe(10);
    expect(checkout.totalSteps).toBe(9);
    expect(r.maxDepth).toBe(3);
    expect(r.hotspotFrames.map((n) => n.name)).toEqual(['lookup']);
  });

  it('rejects oversize, invalid and unsupported input without eval', () => {
    expect(() => parseCpuProfile('x'.repeat(10), 5)).toThrow(ProfileParseError);
    expect(() => parseCpuProfile('{nope')).toThrow(/Invalid JSON/);
    expect(() => parseCpuProfile('{"foo":1}')).toThrow(/missing "nodes"/);
    expect(() => parseCpuProfile('{"traceEvents":[]}')).toThrow(/Chrome Trace/);
  });

  it('PBT-07: any profile of 1..10000 nodes terminates with <= 5000 tree nodes and valid ARIA', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10_000 }), fc.integer({ min: 1, max: 4 }), (count, fanout) => {
        const nodes = Array.from({ length: count }, (_, i) => ({
          id: i + 1,
          callFrame: { functionName: `f${i}`, lineNumber: i % 50 },
          children: [] as number[],
        }));
        for (let i = 1; i < count; i++) nodes[Math.floor((i - 1) / fanout)]!.children.push(i + 1);
        const samples = Array.from({ length: Math.min(count, 500) }, (_, i) => (i % count) + 1);
        const r = parseCpuProfile(JSON.stringify({ nodes, samples }));
        let total = 0;
        const stack = [...r.rootNodes];
        while (stack.length) {
          const n = stack.pop()!;
          total++;
          stack.push(...n.children);
        }
        expect(total).toBeLessThanOrEqual(MAX_TREE_NODES);
        expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
      }),
      { numRuns: 25 },
    );
  });
});
