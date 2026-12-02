import { hierarchy, partition } from 'd3-hierarchy';
import { useMemo } from 'react';
import type { CallTreeNode } from '@echotrace/core';

interface Props {
  roots: readonly CallTreeNode[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

const WIDTH = 640;
const ROW_H = 20;
const MAX_ROWS = 12;
/** Frames narrower than this are not drawn (they would be sub-pixel slivers). */
const MIN_WIDTH = 1.5;
const MAX_RECTS = 700;

interface Bar {
  node: CallTreeNode;
  x: number;
  y: number;
  w: number;
}

interface Layout {
  bars: Bar[];
  rows: number;
  hottest: CallTreeNode | null;
  hottestShare: number;
  total: number;
}

/** Icicle layout: width is a frame's share of all work, rows are call depth. Pure math, no DOM. */
function layoutFlame(roots: readonly CallTreeNode[]): Layout {
  const wrapper = { children: roots as CallTreeNode[] } as unknown as CallTreeNode;
  const root = hierarchy<CallTreeNode>(wrapper, (n) => n.children).sum((n) => (n === wrapper ? 0 : Math.max(0.5, n.selfSteps)));
  const total = root.value ?? 0;
  if (total <= 0) return { bars: [], rows: 0, hottest: null, hottestShare: 0, total: 0 };
  const laidOut = partition<CallTreeNode>().size([WIDTH, 1]).round(false)(root);

  const bars: Bar[] = [];
  let hottest: CallTreeNode | null = null;
  let hottestSelf = 0;
  let hottestRank = 0;
  let rows = 0;
  for (const d of laidOut.descendants()) {
    if (d.depth === 0) continue;
    const row = d.depth - 1;
    if (row >= MAX_ROWS) continue;
    const { x0, x1 } = d;
    // Name a frame that explains the picture: hotspots first, and never the synthetic entry frames.
    const named = !d.data.name.startsWith('(') && d.data.name !== '<main>';
    const rank = named ? d.data.selfSteps * (d.data.isHotspot ? 1000 : 1) : 0;
    if (rank > hottestRank) {
      hottestRank = rank;
      hottestSelf = d.data.selfSteps;
      hottest = d.data;
    }
    if (x1 - x0 < MIN_WIDTH || bars.length >= MAX_RECTS) continue;
    rows = Math.max(rows, row + 1);
    bars.push({ node: d.data, x: x0, y: row * ROW_H, w: x1 - x0 });
  }
  return { bars, rows, hottest, hottestShare: hottestSelf / total, total };
}

function fillFor(n: CallTreeNode): string {
  if (n.limitExceeded || n.exception !== null) return 'var(--fault)';
  if (n.isHotspot) return 'var(--anomaly)';
  return 'var(--flame-calm)';
}

/**
 * Flame radar: a compact icicle of the whole trace, so the widest bars show where the work went.
 * It mirrors the call tree (the accessible, keyboard-operable view), so the graphic is hidden from
 * assistive technology and a text equivalent follows it.
 */
export function FlameRadar({ roots, activeId, onSelect }: Props) {
  const layout = useMemo(() => layoutFlame(roots), [roots]);

  if (layout.bars.length === 0) {
    return (
      <p className="muted" data-testid="flame-empty">
        The flame view appears here after you run a trace.
      </p>
    );
  }
  const height = layout.rows * ROW_H;
  const share = Math.round(layout.hottestShare * 100);
  return (
    <figure className="flame" data-testid="flame-radar">
      <svg viewBox={`0 0 ${WIDTH} ${height}`} className="flame-svg" aria-hidden="true" focusable="false">
        {layout.bars.map((b) => (
          <rect
            key={b.node.id}
            x={b.x}
            y={b.y}
            width={Math.max(0, b.w - 1)}
            height={ROW_H - 2}
            rx={2}
            fill={fillFor(b.node)}
            className={b.node.id === activeId ? 'flame-bar flame-active' : 'flame-bar'}
            data-node-id={b.node.id}
            onClick={() => onSelect(b.node.id)}
          >
            <title>{`${b.node.name}, ${b.node.selfSteps} steps`}</title>
          </rect>
        ))}
      </svg>
      <figcaption className="flame-caption">
        {layout.hottest
          ? `Widest frame: ${layout.hottest.name} holds ${share}% of ${layout.total.toFixed(0)} steps. Amber bars are hotspots, coral bars are faults.`
          : 'Each bar is a frame. Its width is its share of the work.'}
      </figcaption>
    </figure>
  );
}
