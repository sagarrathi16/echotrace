import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { FOLD_ROW_PREFIX, SIBLING_FOLD_LIMIT, buildTreeGridRows, foldParentId } from '../src/index.js';
import type { CallTreeNode } from '../src/index.js';

function node(id: string, parentId: string | null, depth: number, over: Partial<CallTreeNode> = {}, children: CallTreeNode[] = []): CallTreeNode {
  return {
    id,
    parentId,
    name: id,
    line: 1,
    depth,
    selfSteps: 1,
    totalSteps: 1,
    loopTicks: 0,
    isHotspot: false,
    exception: null,
    limitExceeded: false,
    children,
    ...over,
  };
}

/** (root) with `n` flat children; child `hotIndex` is the hot one. */
function flat(n: number, hotIndex: number): CallTreeNode[] {
  const kids = Array.from({ length: n }, (_, i) =>
    node(`c${i}`, 'r', 2, i === hotIndex ? { isHotspot: true, loopTicks: 50, selfSteps: 900 } : { selfSteps: 1 + (i % 7) }),
  );
  return [node('r', null, 1, {}, kids)];
}

describe('treegrid sibling folding', () => {
  it('without options every child is a row (unchanged default)', () => {
    expect(buildTreeGridRows(flat(500, 3), new Set(['r']))).toHaveLength(501);
    expect(buildTreeGridRows(flat(500, 3), 'all')).toHaveLength(501);
  });

  it('mounts about SIBLING_FOLD_LIMIT rows plus one fold row, keeping the hottest child wherever it sits', () => {
    for (const hot of [0, 250, 3999]) {
      const rows = buildTreeGridRows(flat(4000, hot), new Set(['r']), { maxVisibleChildren: SIBLING_FOLD_LIMIT });
      expect(rows).toHaveLength(1 + SIBLING_FOLD_LIMIT + 1);
      expect(rows.some((r) => r.id === `c${hot}` && r.isHotspot)).toBe(true);
      const fold = rows[rows.length - 1]!;
      expect(fold.id).toBe(`${FOLD_ROW_PREFIX}r`);
      expect(foldParentId(fold.id)).toBe('r');
      expect(fold.fold?.hiddenCount).toBe(4000 - SIBLING_FOLD_LIMIT);
      expect(fold.name).toContain('3,900 remaining frames');
      expect(fold.ariaExpanded).toBe(false);
      expect(fold.hasChildren).toBe(true);
    }
  });

  it('keeps ARIA truthful: shown children keep their real posinset of the real setsize', () => {
    const rows = buildTreeGridRows(flat(4000, 3999), new Set(['r']), { maxVisibleChildren: SIBLING_FOLD_LIMIT });
    for (const r of rows) {
      expect(r.ariaLevel).toBeGreaterThanOrEqual(1);
      expect(r.ariaPosInSet).toBeGreaterThanOrEqual(1);
      expect(r.ariaPosInSet).toBeLessThanOrEqual(r.ariaSetSize);
    }
    const hot = rows.find((r) => r.id === 'c3999')!;
    expect(hot.ariaPosInSet).toBe(4000);
    expect(hot.ariaSetSize).toBe(4000);
    const shownPositions = rows.filter((r) => r.ariaLevel === 2 && !r.fold).map((r) => r.ariaPosInSet);
    expect(shownPositions).toEqual([...shownPositions].sort((a, b) => a - b)); // still in call order
  });

  it('pinned and expanded children stay visible; unfolding a parent restores every child', () => {
    const tree = flat(300, 0);
    tree[0]!.children[250] = node('c250', 'r', 2, {}, [node('g', 'c250', 3)]);
    const folded = buildTreeGridRows(tree, new Set(['r']), { maxVisibleChildren: 10, pinnedIds: new Set(['c299']) });
    expect(folded.some((r) => r.id === 'c299')).toBe(true); // pinned (the active row)
    const withExpanded = buildTreeGridRows(tree, new Set(['r', 'c250']), { maxVisibleChildren: 10 });
    expect(withExpanded.some((r) => r.id === 'c250')).toBe(true);
    expect(withExpanded.some((r) => r.id === 'g')).toBe(true);
    const unfolded = buildTreeGridRows(tree, new Set(['r']), { maxVisibleChildren: 10, unfoldedParents: new Set(['r']) });
    expect(unfolded).toHaveLength(301);
    expect(unfolded.some((r) => r.fold)).toBe(false);
  });

  it('a parent at or under the limit never folds', () => {
    const rows = buildTreeGridRows(flat(SIBLING_FOLD_LIMIT, 5), new Set(['r']), { maxVisibleChildren: SIBLING_FOLD_LIMIT });
    expect(rows).toHaveLength(SIBLING_FOLD_LIMIT + 1);
    expect(rows.some((r) => r.fold)).toBe(false);
  });

  it('property: rows <= limit + pinned + 2, the hottest child is always shown, hidden + shown = all children', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 600 }), fc.integer({ min: 1, max: 120 }), fc.nat(), (n, limit, seed) => {
        const hot = seed % n;
        const rows = buildTreeGridRows(flat(n, hot), new Set(['r']), { maxVisibleChildren: limit });
        const children = rows.filter((r) => r.ariaLevel === 2);
        const fold = rows.find((r) => r.fold);
        expect(rows.some((r) => r.id === `c${hot}`)).toBe(true);
        const shown = children.filter((r) => !r.fold).length;
        expect(shown + (fold?.fold?.hiddenCount ?? 0)).toBe(n);
        if (n > limit) expect(shown).toBeLessThanOrEqual(limit);
        else expect(fold).toBeUndefined();
      }),
      { numRuns: 200 },
    );
  });
});
