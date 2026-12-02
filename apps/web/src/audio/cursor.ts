import type { SonificationCue } from '@echotrace/core';

/** Target ceiling for cursor lag behind the audio schedule (REQ-03.5). */
export const MAX_CURSOR_LAG_MS = 32;
const TICK_MS = 8;

export interface CursorEvent {
  cue: SonificationCue;
  /** How far behind the cue's scheduled offset the cursor fired (>= 0). */
  lagMs: number;
}

export interface CursorTimers {
  setInterval: (fn: () => void, ms: number) => unknown;
  clearInterval: (handle: unknown) => void;
}

const realTimers: CursorTimers = {
  setInterval: (fn, ms) => setInterval(fn, ms),
  clearInterval: (handle) => clearInterval(handle as ReturnType<typeof setInterval>),
};

/**
 * Beat-synced playback cursor. It polls the audio clock every 8 ms and emits
 * each cue (with its `line` and `nodeId`) as soon as its offset has been
 * reached, so the highlighted source line, radar sector and treegrid row step
 * together with the sound. requestAnimationFrame is deliberately not used for
 * timing (it is throttled and ~16 ms coarse).
 */
export class PlaybackCursor {
  private handle: unknown = null;
  private index = 0;

  constructor(
    private readonly getTimeMs: () => number,
    private readonly cues: readonly SonificationCue[],
    private readonly totalDurationMs: number,
    private readonly onCue: (event: CursorEvent) => void,
    private readonly onEnd: () => void,
    private readonly timers: CursorTimers = realTimers,
  ) {}

  start(): void {
    this.stop();
    this.index = 0;
    this.handle = this.timers.setInterval(() => this.tick(), TICK_MS);
    this.tick();
  }

  private tick(): void {
    const now = this.getTimeMs();
    while (this.index < this.cues.length) {
      const cue = this.cues[this.index] as SonificationCue;
      if (cue.offsetMs > now) break;
      this.index++;
      this.onCue({ cue, lagMs: Math.max(0, now - cue.offsetMs) });
    }
    if (this.index >= this.cues.length && now >= this.totalDurationMs + 60) {
      this.stop();
      this.onEnd();
    }
  }

  stop(): void {
    if (this.handle !== null) this.timers.clearInterval(this.handle);
    this.handle = null;
  }
}
