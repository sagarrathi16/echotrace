import { useEffect, useMemo } from 'react';
import type { KeyboardEvent } from 'react';
import { buildTreeGridRows } from '@echotrace/core';
import type { CallTreeNode } from '@echotrace/core';
import { navigate } from './treegrid-nav';

export const rowDomId = (id: string): string => `tg-row-${id}`;

interface Props {
  roots: readonly CallTreeNode[];
  expandedIds: ReadonlySet<string>;
  activeId: string | null;
  onActiveChange: (id: string, via: 'keyboard' | 'pointer') => void;
  onToggle: (id: string, expanded: boolean) => void;
  onActivate: (id: string) => void;
}

const HEADERS = ['Frame', 'Depth', 'Hotspot / Ticks', 'Status'] as const;

/** WAI-ARIA treegrid with aria-activedescendant focus management. */
export function TraceTreeGrid({ roots, expandedIds, activeId, onActiveChange, onToggle, onActivate }: Props) {
  const rows = useMemo(() => buildTreeGridRows(roots, expandedIds), [roots, expandedIds]);

  useEffect(() => {
    if (activeId) document.getElementById(rowDomId(activeId))?.scrollIntoView({ block: 'nearest' });
  }, [activeId]);

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.ctrlKey || event.metaKey) return;
    const result = navigate(rows, activeId, { key: event.key, altKey: event.altKey });
    if (!result) return;
    event.preventDefault();
    if (result.setExpanded) onToggle(result.setExpanded.id, result.setExpanded.expanded);
    if (result.activeId !== activeId) onActiveChange(result.activeId, 'keyboard');
    if (result.activate) onActivate(result.activeId);
  };

  return (
    <div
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
          className={`tg-row${row.id === activeId ? ' tg-active' : ''}${row.isHotspot ? ' tg-hotspot' : ''}`}
          aria-level={row.ariaLevel}
          aria-posinset={row.ariaPosInSet}
          aria-setsize={row.ariaSetSize}
          aria-expanded={row.hasChildren ? row.ariaExpanded : undefined}
          aria-selected={row.id === activeId}
          data-node-id={row.id}
          data-line={row.line}
          onClick={() => onActiveChange(row.id, 'pointer')}
        >
          <div role="gridcell" className="tg-cell tg-frame" style={{ paddingLeft: `${(row.ariaLevel - 1) * 16 + 8}px` }}>
            <span aria-hidden="true" className="tg-twisty">
              {row.hasChildren ? (row.ariaExpanded ? '▾' : '▸') : '·'}
            </span>
            {row.values[0]}
          </div>
          <div role="gridcell" className="tg-cell">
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
