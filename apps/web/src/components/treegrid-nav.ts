import type { AriaTreeRowSpec } from '@echotrace/core';

export interface NavKey {
  key: string;
  altKey?: boolean;
}

export interface NavResult {
  /** Row that should become active (aria-activedescendant). */
  activeId: string;
  /** Expand (true) or collapse (false) this row. */
  setExpanded?: { id: string; expanded: boolean };
  /** Replay the focused frame's audio signature. */
  activate?: boolean;
}

/**
 * Pure treegrid keyboard map. `rows` are the currently visible rows in order.
 * Returns null when the key is not handled (so the browser default applies).
 */
export function navigate(rows: readonly AriaTreeRowSpec[], activeId: string | null, input: NavKey): NavResult | null {
  if (rows.length === 0) return null;
  const index = Math.max(0, rows.findIndex((r) => r.id === activeId));
  const current = rows[index] as AriaTreeRowSpec;
  const at = (i: number): NavResult => ({ activeId: (rows[Math.min(rows.length - 1, Math.max(0, i))] as AriaTreeRowSpec).id });

  const parentIndex = (): number => {
    for (let i = index - 1; i >= 0; i--) if ((rows[i] as AriaTreeRowSpec).ariaLevel === current.ariaLevel - 1) return i;
    return -1;
  };

  switch (input.key) {
    case 'ArrowDown':
      if (input.altKey) {
        for (let i = index + 1; i < rows.length; i++) if ((rows[i] as AriaTreeRowSpec).isHotspot) return at(i);
        for (let i = index + 1; i < rows.length; i++) {
          const r = rows[i] as AriaTreeRowSpec;
          if (r.ariaLevel < current.ariaLevel) break;
          if (r.ariaLevel === current.ariaLevel) return at(i);
        }
        return at(index);
      }
      return at(index + 1);
    case 'ArrowUp': {
      if (input.altKey) {
        const p = parentIndex();
        return p >= 0 ? at(p) : at(index);
      }
      return at(index - 1);
    }
    case 'ArrowRight':
      if (current.hasChildren && current.ariaExpanded === false) {
        return { activeId: current.id, setExpanded: { id: current.id, expanded: true } };
      }
      if (current.hasChildren && current.ariaExpanded === true) return at(index + 1);
      return at(index);
    case 'ArrowLeft':
      if (current.hasChildren && current.ariaExpanded === true) {
        return { activeId: current.id, setExpanded: { id: current.id, expanded: false } };
      }
      {
        const p = parentIndex();
        return p >= 0 ? at(p) : at(index);
      }
    case 'Home':
      return at(0);
    case 'End':
      return at(rows.length - 1);
    case 'Enter':
    case ' ':
      return current.hasChildren
        ? { activeId: current.id, setExpanded: { id: current.id, expanded: !current.ariaExpanded }, activate: true }
        : { activeId: current.id, activate: true };
    default:
      return null;
  }
}
