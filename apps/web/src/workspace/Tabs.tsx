import type { KeyboardEvent, ReactNode } from 'react';
import { useRef } from 'react';

export interface TabSpec {
  id: string;
  label: string;
  content: ReactNode;
}

interface Props {
  /** Accessible name of the tab list. */
  label: string;
  tabs: readonly TabSpec[];
  value: string;
  onChange: (id: string) => void;
}

export const tabId = (id: string): string => `ws-tab-${id}`;
export const panelId = (id: string): string => `ws-panel-${id}`;

/**
 * WAI-ARIA tabs with automatic activation: Left and Right move to the previous or next tab and show it, Home and End go
 * to the first and last. Only the selected tab is in the Tab order; Tab moves on into its panel.
 *
 * Every panel stays mounted and the others are `hidden`, so what a panel holds keeps running when it is not shown: the
 * sonar keeps drawing, the drop zone keeps listening for a paste, and the transcript keeps its history.
 */
export function Tabs({ label, tabs, value, onChange }: Props) {
  const refs = useRef(new Map<string, HTMLButtonElement>());

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number): void => {
    const last = tabs.length - 1;
    const next =
      event.key === 'ArrowRight' ? (index === last ? 0 : index + 1) : event.key === 'ArrowLeft' ? (index === 0 ? last : index - 1) : event.key === 'Home' ? 0 : event.key === 'End' ? last : -1;
    if (next < 0) return;
    event.preventDefault();
    const tab = tabs[next] as TabSpec;
    onChange(tab.id);
    refs.current.get(tab.id)?.focus();
  };

  return (
    <div className="ws-tabs">
      <div role="tablist" aria-label={label} className="ws-tablist">
        {tabs.map((t, i) => {
          const selected = t.id === value;
          return (
            <button
              key={t.id}
              ref={(el) => {
                if (el) refs.current.set(t.id, el);
                else refs.current.delete(t.id);
              }}
              type="button"
              role="tab"
              id={tabId(t.id)}
              className="ws-tab"
              aria-selected={selected}
              aria-controls={panelId(t.id)}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={panelId(t.id)} aria-labelledby={tabId(t.id)} className="ws-tabpanel" hidden={t.id !== value} tabIndex={0}>
          {t.content}
        </div>
      ))}
    </div>
  );
}
