import type { AriaTreeRowSpec, CallTreeNode } from '@echotrace/core';
import { SIBLING_FOLD_LIMIT, buildTreeGridRows, foldParentId } from '@echotrace/core';
import type { KeyboardEvent } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { navigate } from './treegrid-nav';

export const rowDomId = (id: string): string => `tg-row-${id}`;

interface Props {
  roots: readonly CallTreeNode[];
  expandedIds: ReadonlySet<string>;
  activeId: string | null;
  onActiveChange: (id: string, via: 'keyboard' | 'pointer') => void;
  onToggle: (id: string, expanded: boolean) => void;
  onActivate: (id: string) => void;
  /** Plain-text message for the polite live region (used for the "+ K remaining frames" row). */
  onAnnounce?: (text: string) => void;
}

/** Line sits beside the frame so a row read aloud says where the frame is ("findProduct, line 4, depth 3 ..."). */
const HEADERS = ['Frame', 'Line', 'Depth', 'Hotspot / Ticks', 'Status'] as const;

/**
 * WAI-ARIA treegrid with aria-activedescendant focus management.
 *
 * A parent with more than SIBLING_FOLD_LIMIT direct children shows its hottest children and one
 * collapsed "+ K remaining frames" row, so a flat 4000-frame profile mounts about 100 rows instead of 4000.
 * Enter, Space, ArrowRight or a click on that row reveals the rest.
 */
export function TraceTreeGrid({ roots, expandedIds, activeId, onActiveChange, onToggle, onActivate, onAnnounce }: Props) {
  const [unfolded, setUnfolded] = useState<{ roots: readonly CallTreeNode[]; parents: ReadonlySet<string> }>({ roots, parents: new Set() });
  // A new trace starts folded again.
  const unfoldedParents = unfolded.roots === roots ? unfolded.parents : new Set<string>();

  const rows = useMemo(
    () =>
      buildTreeGridRows(roots, expandedIds, {
        maxVisibleChildren: SIBLING_FOLD_LIMIT,
        pinnedIds: new Set(activeId ? [activeId] : []),
        unfoldedParents,
      }),
    [roots, expandedIds, activeId, unfoldedParents],
  );

  const gridRef = useRef<HTMLDivElement>(null);

  // Keep the active row visible by scrolling the tree itself. scrollIntoView() would also scroll the whole page,
  // dragging a visitor away from wherever they are (for example the hero) every time the cursor moves.
  useEffect(() => {
    const grid = gridRef.current;
    const row = activeId ? document.getElementById(rowDomId(activeId)) : null;
    if (!grid || !row) return;
    const header = grid.querySelector<HTMLElement>('.tg-header')?.offsetHeight ?? 0;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (top < grid.scrollTop + header) grid.scrollTop = Math.max(0, top - header);
    else if (bottom > grid.scrollTop + grid.clientHeight) grid.scrollTop = bottom - grid.clientHeight;
  }, [activeId]);

  /** Reveal the folded siblings under `row` and move focus to the first revealed frame. */
  const unfold = (row: AriaTreeRowSpec): void => {
    if (!row.fold) return;
    const parents = new Set(unfoldedParents);
    parents.add(row.fold.parentId);
    setUnfolded({ roots, parents });
    onActiveChange(row.fold.firstHiddenId, 'keyboard');
    onAnnounce?.(`Showing ${row.fold.hiddenCount.toLocaleString('en-US')} more frames.`);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.ctrlKey || event.metaKey) return;
    const result = navigate(rows, activeId, { key: event.key, altKey: event.altKey });
    if (!result) return;
    event.preventDefault();
    const foldRow = foldParentId(result.activeId) !== null ? rows.find((r) => r.id === result.activeId) : undefined;
    if (foldRow && result.setExpanded?.expanded) {
      unfold(foldRow);
      return;
    }
    if (result.setExpanded && foldParentId(result.setExpanded.id) === null) onToggle(result.setExpanded.id, result.setExpanded.expanded);
    if (result.activeId !== activeId) {
      onActiveChange(result.activeId, 'keyboard');
      if (foldRow) onAnnounce?.(`${foldRow.name}. Press Enter to show them.`);
    }
    if (result.activate && !foldRow) onActivate(result.activeId);
  };

  return (
    <div
      ref={gridRef}
      id="trace-tree"
      className="treegrid"
      role="treegrid"
      aria-label="Execution Trace Call Tree"
      tabIndex={0}
      aria-activedescendant={activeId && rows.some((r) => r.id === activeId) ? rowDomId(activeId) : undefined}
      onKeyDown={onKeyDown}
      data-testid="trace-treegrid"
    >
      <div role="row" className="tg-row tg-header">
        {HEADERS.map((h) => (
          <div role="columnheader" key={h} className="tg-cell">
            {h}
          </div>
        ))}
      </div>
      {rows.map((row) => (
        <div
          key={row.id}
          id={rowDomId(row.id)}
          role="row"
          className={`tg-row${row.id === activeId ? ' tg-active' : ''}${row.isHotspot ? ' tg-hotspot' : ''}${row.fold ? ' tg-fold' : ''}`}
          aria-level={row.ariaLevel}
          aria-posinset={row.ariaPosInSet}
          aria-setsize={row.ariaSetSize}
          aria-expanded={row.hasChildren ? row.ariaExpanded : undefined}
          aria-selected={row.id === activeId}
          data-node-id={row.id}
          data-line={row.line}
          data-fold-hidden={row.fold?.hiddenCount}
          onClick={() => {
            if (row.fold) unfold(row);
            else onActiveChange(row.id, 'pointer');
          }}
        >
          {/* The indent is capped (--tg-indent-max, a share of the column), so a frame twelve calls deep keeps room for its name. */}
          <div
            role="gridcell"
            className="tg-cell tg-frame"
            style={{ paddingLeft: `calc(min(${row.ariaLevel - 1} * var(--tg-indent, 16px), var(--tg-indent-max, 100%)) + 8px)` }}
          >
            <span aria-hidden="true" className="tg-twisty">
              {row.hasChildren ? (row.ariaExpanded ? '▾' : '▸') : '·'}
            </span>
            {row.values[0]}
          </div>
          {/* Hidden words make bare numbers self-explaining when a screen reader reads the whole row. */}
          <div role="gridcell" className="tg-cell">
            {!row.fold && (
              <>
                <span className="visually-hidden">line </span>
                {row.line}
              </>
            )}
          </div>
          <div role="gridcell" className="tg-cell">
            {row.values[1] !== '' && <span className="visually-hidden">depth </span>}
            {row.values[1]}
          </div>
          <div role="gridcell" className="tg-cell">
            {row.values[2]}
          </div>
          <div role="gridcell" className="tg-cell">
            {row.values[3]}
          </div>
        </div>
      ))}
    </div>
  );
}
