import type { PyodideState } from '../workers/protocol';

const LABEL: Record<PyodideState, string> = {
  warming: 'Warming',
  ready: 'Ready',
  offline: 'Offline',
};

interface Props {
  state: PyodideState;
  detail?: string | undefined;
}

export function PyodideStatusPill({ state, detail }: Props) {
  return (
    <span className={`pill pill-${state}`} role="status" data-testid="pyodide-pill" data-state={state} title={detail}>
      Python Engine: {LABEL[state]}
    </span>
  );
}
