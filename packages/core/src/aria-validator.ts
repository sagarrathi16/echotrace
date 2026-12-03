import type {
  AriaInvariantConfig,
  AriaInvariantReport,
  AriaTreeRowSpec,
  AriaViolationCode,
  CallTreeNode,
} from './types.js';

const CELLS: AriaTreeRowSpec['cells'] = ['Frame', 'Depth', 'Hotspot/Ticks', 'Status'];

function statusOf(node: CallTreeNode): string {
  if (node.limitExceeded) return 'TraceLimitExceeded';
  if (node.exception !== null) return `Exception: ${node.exception}`;
  if (node.isHotspot) return 'Hotspot';
  return 'OK';
}

/** A parent with more direct children than this shows only its most important ones (see `TreeGridOptions`). */
export const SIBLING_FOLD_LIMIT = 100;

/** Id prefix of the synthetic "+ K remaining frames" row. */
export const FOLD_ROW_PREFIX = 'fold:';

export interface TreeGridOptions {
  /**
   * When an expanded parent has more direct children than this, render only the top `maxVisibleChildren`
   * (hotspots first, then loop ticks, then self steps), every child in `pinnedIds`, and every expanded child,
   * and fold the rest behind one "+ K remaining frames" row. Omit to render every child.
   */
  maxVisibleChildren?: number;
  /** Children that must stay visible, e.g. the active row. */
  pinnedIds?: ReadonlySet<string>;
  /** Parents whose folded children the user has already revealed. */
  unfoldedParents?: ReadonlySet<string>;
}

/** Parent id encoded in a fold row id, or null when `rowId` is not a fold row. */
export function foldParentId(rowId: string): string | null {
  return rowId.startsWith(FOLD_ROW_PREFIX) ? rowId.slice(FOLD_ROW_PREFIX.length) : null;
}

/**
 * Flatten a call tree into visible treegrid rows. Rows are visible when every
 * ancestor is in `expandedIds`; pass `'all'` to expand the whole tree.
 *
 * Folded sets keep truthful ARIA: shown children keep their real `aria-posinset` out of the real
 * `aria-setsize`, and the fold row is a collapsed (`aria-expanded="false"`) stand-in for the hidden ones.
 */
export function buildTreeGridRows(
  roots: readonly CallTreeNode[],
  expandedIds: ReadonlySet<string> | 'all' = 'all',
  options: TreeGridOptions = {},
): AriaTreeRowSpec[] {
  const rows: AriaTreeRowSpec[] = [];
  const isExpanded = (id: string): boolean => expandedIds === 'all' || expandedIds.has(id);
  const limit = options.maxVisibleChildren;

  type Item =
    | { kind: 'node'; node: CallTreeNode; level: number; pos: number; size: number }
    | { kind: 'fold'; parent: CallTreeNode; hidden: CallTreeNode[]; level: number; size: number };

  /** Children to show (original index kept) and the ones to fold. */
  const split = (node: CallTreeNode): { shown: Array<{ child: CallTreeNode; index: number }>; hidden: CallTreeNode[] } => {
    const all = node.children.map((child, index) => ({ child, index }));
    if (limit === undefined || all.length <= limit || options.unfoldedParents?.has(node.id)) return { shown: all, hidden: [] };
    const keep = new Set<number>(
      [...all]
        .sort(
          (a, b) =>
            Number(b.child.isHotspot) - Number(a.child.isHotspot) ||
            b.child.loopTicks - a.child.loopTicks ||
            b.child.selfSteps - a.child.selfSteps ||
            a.index - b.index,
        )
        .slice(0, limit)
        .map((x) => x.index),
    );
    for (const { child, index } of all) {
      if (options.pinnedIds?.has(child.id)) keep.add(index);
      if (expandedIds !== 'all' && child.children.length > 0 && expandedIds.has(child.id)) keep.add(index);
    }
    return { shown: all.filter((x) => keep.has(x.index)), hidden: all.filter((x) => !keep.has(x.index)).map((x) => x.child) };
  };

  const pushChildren = (work: Item[], node: CallTreeNode, level: number): void => {
    const { shown, hidden } = split(node);
    if (hidden.length > 0) work.push({ kind: 'fold', parent: node, hidden, level: level + 1, size: node.children.length });
    for (let i = shown.length - 1; i >= 0; i--) {
      const { child, index } = shown[i] as { child: CallTreeNode; index: number };
      work.push({ kind: 'node', node: child, level: level + 1, pos: index + 1, size: node.children.length });
    }
  };

  const work: Item[] = [];
  for (let i = roots.length - 1; i >= 0; i--) {
    work.push({ kind: 'node', node: roots[i] as CallTreeNode, level: 1, pos: i + 1, size: roots.length });
  }
  while (work.length > 0) {
    const item = work.pop() as Item;
    if (item.kind === 'fold') {
      const n = item.hidden.length;
      const label = `+ ${n.toLocaleString('en-US')} remaining frames`;
      rows.push({
        id: `${FOLD_ROW_PREFIX}${item.parent.id}`,
        name: label,
        line: item.parent.line,
        ariaLevel: item.level,
        ariaPosInSet: item.size,
        ariaSetSize: item.size,
        ariaExpanded: false,
        hasChildren: true,
        isHotspot: false,
        role: 'row',
        cells: CELLS,
        values: [`${label} (Enter shows them)`, '', '', ''],
        fold: { parentId: item.parent.id, hiddenCount: n, firstHiddenId: (item.hidden[0] as CallTreeNode).id },
      });
      continue;
    }
    const { node, level, pos, size } = item;
    const hasChildren = node.children.length > 0;
    const expanded = hasChildren && isExpanded(node.id);
    const row: AriaTreeRowSpec = {
      id: node.id,
      name: node.name,
      line: node.line,
      ariaLevel: level,
      ariaPosInSet: pos,
      ariaSetSize: size,
      hasChildren,
      isHotspot: node.isHotspot,
      role: 'row',
      cells: CELLS,
      values: [node.name, String(node.depth), `${node.isHotspot ? 'Hotspot ' : ''}${node.loopTicks} ${node.loopTicks === 1 ? 'tick' : 'ticks'}`, statusOf(node)],
    };
    if (hasChildren) row.ariaExpanded = expanded;
    rows.push(row);
    if (expanded) pushChildren(work, node, level);
  }
  return rows;
}

/** Structural WAI-ARIA treegrid validator plus live-region hygiene checks. */
export function checkAriaInvariants(roots: readonly CallTreeNode[], config: AriaInvariantConfig = {}): AriaInvariantReport {
  const violations: AriaInvariantReport['violations'] = [];
  const add = (code: AriaViolationCode, message: string, nodeId?: string): void => {
    violations.push(nodeId === undefined ? { code, message } : { code, nodeId, message });
  };

  const nodesById = new Map<string, CallTreeNode>();
  const stack: CallTreeNode[] = [...roots];
  while (stack.length > 0) {
    const n = stack.pop() as CallTreeNode;
    nodesById.set(n.id, n);
    for (const c of n.children) stack.push(c);
  }

  const rows = buildTreeGridRows(roots, 'all');
  const siblingSets = new Map<string, number[]>();
  for (const row of rows) {
    const node = nodesById.get(row.id) as CallTreeNode;
    if (row.ariaLevel < 1) add('INVALID_LEVEL', `Row ${row.id} has aria-level ${row.ariaLevel} (< 1)`, row.id);
    if (node.depth < 1) add('INVALID_LEVEL', `Node ${row.id} has depth ${node.depth} (< 1)`, row.id);
    else if (node.depth !== row.ariaLevel) {
      add('NON_MONOTONIC_DEPTH', `Node ${row.id} depth ${node.depth} does not match tree level ${row.ariaLevel}`, row.id);
    }
    if (row.ariaPosInSet < 1 || row.ariaPosInSet > row.ariaSetSize) {
      add('INVALID_POSINSET', `Row ${row.id} aria-posinset ${row.ariaPosInSet} outside 1..${row.ariaSetSize}`, row.id);
    }
    if (row.hasChildren && typeof row.ariaExpanded !== 'boolean') {
      add('MISSING_EXPANDED_STATE', `Parent row ${row.id} must expose aria-expanded`, row.id);
    }
    if (!row.hasChildren && row.ariaExpanded !== undefined) {
      add('MISSING_EXPANDED_STATE', `Leaf row ${row.id} must not expose aria-expanded`, row.id);
    }
    const key = node.parentId ?? '';
    const seen = siblingSets.get(key) ?? [];
    seen.push(row.ariaPosInSet);
    siblingSets.set(key, seen);
  }
  for (const [parent, positions] of siblingSets) {
    const sorted = [...positions].sort((a, b) => a - b);
    sorted.forEach((p, i) => {
      if (p !== i + 1) add('INVALID_POSINSET', `Sibling set under ${parent || 'root'} has gap or duplicate posinset ${p}`);
    });
  }

  if (config.livePoliteness !== undefined && config.livePoliteness !== 'polite') {
    add('ASSERTIVE_LIVE_FORBIDDEN', `aria-live must be "polite", got "${config.livePoliteness}"`);
  }
  // `!(x >= 180)` also rejects NaN and non-numeric values.
  if (config.debounceMs !== undefined && !(config.debounceMs >= 180)) {
    add('LIVE_DEBOUNCE_TOO_SHORT', `Live-region debounce ${config.debounceMs} ms is below 180 ms`);
  }
  if (config.cancelsSpeech !== undefined && config.cancelsSpeech !== true) {
    add('SPEECH_CANCEL_REQUIRED', 'speechSynthesis.cancel() must be called before each utterance');
  }
  return { valid: violations.length === 0, violations };
}
