import type { PyodideState } from '../workers/protocol';

export const OFFLINE_LABEL = 'Python Engine: Offline (JS/TS + .cpuprofile Active)';

/** Visible pill text for each warm-up state (REQ-02.1). */
export function pillLabel(state: PyodideState, progressPct?: number): string {
  if (state === 'ready') return 'Python Engine: Ready';
  if (state === 'offline') return OFFLINE_LABEL;
  const pct = Math.max(0, Math.min(100, Math.round(progressPct ?? 0)));
  return `Python Engine: Warming ${pct}%`;
}

interface Props {
  state: PyodideState;
  detail?: string | undefined;
  progressPct?: number | undefined;
}

/**
 * Only the state word lives in the polite status region, so a screen reader hears "Warming" once and then "Ready" or
 * "Offline", instead of every stage percentage (which could also cut off a run summary). The percentage is shown, not read.
 */
export function PyodideStatusPill({ state, detail, progressPct }: Props) {
  const full = pillLabel(state, progressPct);
  const spoken = state === 'warming' ? 'Python Engine: Warming' : full;
  return (
    <span
      className={`pill pill-${state}`}
      data-testid="pyodide-pill"
      data-state={state}
      data-progress={state === 'warming' ? Math.round(progressPct ?? 0) : undefined}
      title={detail}
    >
      <span role="status" aria-live="polite">
        {spoken}
      </span>
      {state === 'warming' && <span aria-hidden="true">{full.slice(spoken.length)}</span>}
    </span>
  );
}
