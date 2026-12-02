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

export function PyodideStatusPill({ state, detail, progressPct }: Props) {
  return (
    <span
      className={`pill pill-${state}`}
      role="status"
      aria-live="polite"
      data-testid="pyodide-pill"
      data-state={state}
      data-progress={state === 'warming' ? Math.round(progressPct ?? 0) : undefined}
      title={detail}
    >
      {pillLabel(state, progressPct)}
    </span>
  );
}
