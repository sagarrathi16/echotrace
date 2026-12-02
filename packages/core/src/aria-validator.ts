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

/**
 * Flatten a call tree into visible treegrid rows. Rows are visible when every
 * ancestor is in `expandedIds`; pass `'all'` to expand the whole tree.
 */
export function buildTreeGridRows(
  roots: readonly CallTreeNode[],
  expandedIds: ReadonlySet<string> | 'all' = 'all',
): AriaTreeRowSpec[] {
  const rows: AriaTreeRowSpec[] = [];
  const isExpanded = (id: string): boolean => expandedIds === 'all' || expandedIds.has(id);

  interface Item {
    node: CallTreeNode;
    level: number;
    pos: number;
    size: number;
  }
  const work: Item[] = [];
  for (let i = roots.length - 1; i >= 0; i--) {
    work.push({ node: roots[i] as CallTreeNode, level: 1, pos: i + 1, size: roots.length });
  }
  while (work.length > 0) {
    const { node, level, pos, size } = work.pop() as Item;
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
      values: [node.name, String(node.depth), `${node.isHotspot ? 'Hotspot ' : ''}${node.loopTicks} ticks`, statusOf(node)],
    };
    if (hasChildren) row.ariaExpanded = expanded;
    rows.push(row);
    if (expanded) {
      for (let i = node.children.length - 1; i >= 0; i--) {
        work.push({ node: node.children[i] as CallTreeNode, level: level + 1, pos: i + 1, size: node.children.length });
      }
    }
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
