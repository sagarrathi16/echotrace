import type { CallTreeNode } from '@echotrace/core';
import { hierarchy, partition } from 'd3-hierarchy';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';

interface Props {
  roots: readonly CallTreeNode[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** Layout units across. The drawing stretches to the card's width; rows keep a fixed pixel height. */
const WIDTH = 640;
/** Pixel height of one row of bars (the bar is ROW_PX - ROW_GAP_PX tall). */
const ROW_PX = 26;
const ROW_GAP_PX = 3;
const MAX_ROWS = 12;
/** Frames narrower than this (layout units) are not drawn: they would be sub-pixel slivers. */
const MIN_WIDTH = 1.5;
const MAX_RECTS = 700;
/** A bar gets a name only when it is at least this many pixels wide on screen. */
const MIN_LABEL_PX = 56;

interface Bar {
  node: CallTreeNode;
  x: number;
  row: number;
  w: number;
}

interface Focus {
  node: CallTreeNode;
  /** Work in this frame and everything it calls (the width of its bar), in the drawing's own units. */
  whole: number;
  /** Work in its own code. */
  own: number;
}

interface Layout {
  bars: Bar[];
  rows: number;
  /** The frame the caption explains: the hotspot (or busiest frame) with the most work in its own code. */
  focus: Focus | null;
  total: number;
}

/** Synthetic frames that hold a run together but are not code anyone wrote. */
const isSynthetic = (n: CallTreeNode): boolean => n.name.startsWith('(') || n.name === '<main>' || n.name === '<anonymous>';

/** Icicle layout: width is a frame's share of all work (its own plus its callees'), rows are call depth. Pure math, no DOM. */
function layoutFlame(roots: readonly CallTreeNode[]): Layout {
  const wrapper = { children: roots as CallTreeNode[] } as unknown as CallTreeNode;
  const root = hierarchy<CallTreeNode>(wrapper, (n) => n.children).sum((n) => (n === wrapper ? 0 : Math.max(0.5, n.selfSteps)));
  const total = root.value ?? 0;
  if (total <= 0) return { bars: [], rows: 0, focus: null, total: 0 };
  const laidOut = partition<CallTreeNode>().size([WIDTH, 1]).round(false)(root);

  const bars: Bar[] = [];
  let focus: Focus | null = null;
  let focusRank = 0;
  let rows = 0;
  for (const d of laidOut.descendants()) {
    if (d.depth === 0) continue;
    const row = d.depth - 1;
    if (row >= MAX_ROWS) continue;
    const rank = isSynthetic(d.data) ? 0 : d.data.selfSteps * (d.data.isHotspot ? 1000 : 1);
    if (rank > focusRank) {
      focusRank = rank;
      focus = { node: d.data, whole: d.value ?? 0, own: Math.max(0.5, d.data.selfSteps) };
    }
    const { x0, x1 } = d;
    if (x1 - x0 < MIN_WIDTH || bars.length >= MAX_RECTS) continue;
    rows = Math.max(rows, row + 1);
    bars.push({ node: d.data, x: x0, row, w: x1 - x0 });
  }
  return { bars, rows, focus, total };
}

function fillFor(n: CallTreeNode): string {
  if (n.limitExceeded || n.exception !== null) return 'var(--fault)';
  if (n.isHotspot) return 'var(--anomaly)';
  return 'var(--flame-calm)';
}

const pct = (part: number, total: number): number => Math.round((part / total) * 100);

/** What the picture shows, in one sentence: the frame that matters, its share of the work, and how much is its own code. */
function captionFor(focus: Focus, total: number): string {
  const whole = pct(focus.whole, total);
  const own = pct(focus.own, total);
  const split = whole === own ? 'all of it in its own code' : `${own}% in its own code, the rest in the calls it makes`;
  return `${focus.node.name} takes ${whole}% of the work, ${split}. Amber bars are hotspots, coral bars are faults.`;
}

/**
 * Flame radar: a compact icicle of the whole trace, so the widest bars show where the work went.
 * It mirrors the call tree (the accessible, keyboard-operable view), so the drawing and its labels are hidden from
 * assistive technology, and the caption says the same thing in words.
 */
export function FlameRadar({ roots, activeId, onSelect }: Props) {
  const layout = useMemo(() => layoutFlame(roots), [roots]);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(0);

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    setStageWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setStageWidth(entry?.contentRect.width ?? el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, [layout.bars.length]);

  if (layout.bars.length === 0) {
    return (
      <p className="muted" data-testid="flame-empty">
        The flame view appears here after you run a trace.
      </p>
    );
  }
  const height = layout.rows * ROW_PX;
  const unitPx = stageWidth / WIDTH;
  return (
    <figure className="flame" data-testid="flame-radar" data-total={Math.round(layout.total)}>
      <div ref={stageRef} className="flame-stage" style={{ height }}>
        <svg viewBox={`0 0 ${WIDTH} ${height}`} preserveAspectRatio="none" className="flame-svg" aria-hidden="true" focusable="false">
          {layout.bars.map((b) => (
            <rect
              key={b.node.id}
              x={b.x}
              y={b.row * ROW_PX}
              width={Math.max(0, b.w - 1)}
              height={ROW_PX - ROW_GAP_PX}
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
        <div className="flame-labels" aria-hidden="true">
          {layout.bars
            .filter((b) => b.w * unitPx >= MIN_LABEL_PX)
            .map((b) => (
              <span
                key={b.node.id}
                className={`flame-label${b.node.isHotspot || b.node.exception !== null || b.node.limitExceeded ? ' flame-label-dark' : ''}`}
                style={{ left: `${(b.x / WIDTH) * 100}%`, top: b.row * ROW_PX, width: `${(Math.max(0, b.w - 1) / WIDTH) * 100}%`, height: ROW_PX - ROW_GAP_PX }}
              >
                {b.node.name}
              </span>
            ))}
        </div>
      </div>
      <figcaption className="flame-caption">
        {layout.focus ? captionFor(layout.focus, layout.total) : 'Each bar is a frame. Its width is its share of the work.'} Select a bar to find it in the call tree.
      </figcaption>
    </figure>
  );
}
