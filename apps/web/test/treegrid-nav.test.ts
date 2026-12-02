import type { CallTreeNode } from '@echotrace/core';
import { buildTreeGridRows } from '@echotrace/core';
import { describe, expect, it } from 'vitest';
import { navigate } from '../src/components/treegrid-nav';

function node(id: string, depth: number, children: CallTreeNode[] = [], hot = false): CallTreeNode {
  return {
    id,
    parentId: null,
    name: id,
    line: 1,
    depth,
    selfSteps: 1,
    totalSteps: 1,
    loopTicks: 0,
    isHotspot: hot,
    exception: null,
    limitExceeded: false,
    children,
  };
}

// root
//  ├─ a
//  │   ├─ a1
//  │   └─ a2 (hotspot)
//  └─ b
const tree = [node('root', 1, [node('a', 2, [node('a1', 3), node('a2', 3, [], true)]), node('b', 2)])];
const open = new Set(['root', 'a']);
const rows = () => buildTreeGridRows(tree, open);

describe('treegrid keyboard map on a folded set', () => {
  const kids = Array.from({ length: 12 }, (_, i) => node(`k${i}`, 2, [], i === 9));
  const folded = () => buildTreeGridRows([node('top', 1, kids)], new Set(['top']), { maxVisibleChildren: 3 });

  it('Alt+ArrowDown still finds the hotspot, and the fold row opens with Enter, Space and ArrowRight', () => {
    const rows2 = folded();
    expect(rows2.map((r) => r.id)).toEqual(['top', 'k0', 'k1', 'k9', 'fold:top']);
    expect(navigate(rows2, 'top', { key: 'ArrowDown', altKey: true })?.activeId).toBe('k9');
    for (const key of ['Enter', ' ', 'ArrowRight']) {
      expect(navigate(rows2, 'fold:top', { key })?.setExpanded).toEqual({ id: 'fold:top', expanded: true });
    }
    expect(navigate(rows2, 'fold:top', { key: 'ArrowLeft' })?.activeId).toBe('top'); // collapsed row goes to its parent
    expect(navigate(rows2, 'k9', { key: 'ArrowDown' })?.activeId).toBe('fold:top');
  });
});

describe('treegrid keyboard map', () => {
  it('Arrow Down/Up, Home and End move through visible rows and clamp at the ends', () => {
    expect(navigate(rows(), 'root', { key: 'ArrowDown' })?.activeId).toBe('a');
    expect(navigate(rows(), 'a', { key: 'ArrowUp' })?.activeId).toBe('root');
    expect(navigate(rows(), 'root', { key: 'ArrowUp' })?.activeId).toBe('root');
    expect(navigate(rows(), 'a1', { key: 'End' })?.activeId).toBe('b');
    expect(navigate(rows(), 'b', { key: 'Home' })?.activeId).toBe('root');
    expect(navigate(rows(), 'b', { key: 'ArrowDown' })?.activeId).toBe('b');
  });

  it('Arrow Right expands, then enters; Arrow Left collapses, then goes to the parent', () => {
    const collapsed = buildTreeGridRows(tree, new Set(['root']));
    expect(navigate(collapsed, 'a', { key: 'ArrowRight' })?.setExpanded).toEqual({ id: 'a', expanded: true });
    expect(navigate(rows(), 'a', { key: 'ArrowRight' })?.activeId).toBe('a1');
    expect(navigate(rows(), 'a', { key: 'ArrowLeft' })?.setExpanded).toEqual({ id: 'a', expanded: false });
    expect(navigate(rows(), 'a1', { key: 'ArrowLeft' })?.activeId).toBe('a');
  });

  it('Alt+ArrowUp jumps to the parent; Alt+ArrowDown to the next hotspot, else the next sibling', () => {
    expect(navigate(rows(), 'a1', { key: 'ArrowUp', altKey: true })?.activeId).toBe('a');
    expect(navigate(rows(), 'a', { key: 'ArrowDown', altKey: true })?.activeId).toBe('a2');
    // nothing ahead at this level: stay put
    expect(navigate(rows(), 'a2', { key: 'ArrowDown', altKey: true })?.activeId).toBe('a2');
    // no hotspot anywhere: next sibling
    const plain = buildTreeGridRows([node('r', 1, [node('x', 2, [node('x1', 3)]), node('y', 2)])], new Set(['r', 'x']));
    expect(navigate(plain, 'x', { key: 'ArrowDown', altKey: true })?.activeId).toBe('y');
  });

  it('Enter and Space toggle parents and request the audio replay', () => {
    for (const key of ['Enter', ' ']) {
      const r = navigate(rows(), 'a', { key });
      expect(r?.setExpanded).toEqual({ id: 'a', expanded: false });
      expect(r?.activate).toBe(true);
    }
    expect(navigate(rows(), 'b', { key: 'Enter' })).toEqual({ activeId: 'b', activate: true });
  });

  it('ignores unrelated keys', () => {
    expect(navigate(rows(), 'a', { key: 'x' })).toBeNull();
  });
});
