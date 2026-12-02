import type { SonificationCue, SonificationSchedule } from '@echotrace/core';
import { renderCuesOffline } from './audio/webaudio-engine';
import type { RenderStats } from './audio/webaudio-engine';

export interface CursorLogEntry {
  line: number;
  nodeId: string;
  run: string | null;
  /** Lag of the cursor emit behind the cue's scheduled offset (audio clock). */
  emitLagMs: number;
  /** Lag when the highlight was committed to the DOM (audio clock). */
  commitLagMs: number | null;
}

export type CueFilter = 'all' | 'healthy' | 'hotspot' | 'halt';

export interface EchoTraceDiagnostics {
  cursorLog: CursorLogEntry[];
  lastSchedule: SonificationSchedule | null;
  renderOffline: (filter: CueFilter) => Promise<RenderStats>;
}

declare global {
  interface Window {
    __echotrace?: EchoTraceDiagnostics;
  }
}

/** Read-only measurement hooks, installed only when the page URL contains `?e2e=1`. */
export function diagnosticsEnabled(): boolean {
  return new URLSearchParams(window.location.search).get('e2e') === '1';
}

export function installDiagnostics(): EchoTraceDiagnostics {
  const diag: EchoTraceDiagnostics = {
    cursorLog: [],
    lastSchedule: null,
    async renderOffline(filter) {
      const cues: SonificationCue[] = diag.lastSchedule?.cues ?? [];
      const pick = cues.filter((c) => {
        if (filter === 'all') return true;
        if (filter === 'halt') return c.isHaltChime;
        if (filter === 'hotspot') return c.timbre === 'sawtooth' && !c.isHaltChime;
        return c.timbre === 'sine' && !c.isHaltChime;
      });
      return renderCuesOffline(pick);
    },
  };
  window.__echotrace = diag;
  return diag;
}
