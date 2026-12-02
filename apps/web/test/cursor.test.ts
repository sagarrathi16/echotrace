import { describe, expect, it } from 'vitest';
import type { SonificationCue } from '@echotrace/core';
import { MAX_CURSOR_LAG_MS, PlaybackCursor } from '../src/audio/cursor';

const cue = (n: number, offsetMs: number, line: number): SonificationCue => ({
  nodeId: `n${n}`,
  line,
  seqStart: n,
  offsetMs,
  durationMs: 45,
  depth: 1,
  baseFrequencyHz: 261.63,
  endFrequencyHz: 261.63,
  timbre: 'sine',
  pulseCount: 1,
  pulseRateHz: 0,
  stereoPan: 0,
  gain: 0.1,
  isHaltChime: false,
  caption: 'c',
});

describe('PlaybackCursor', () => {
  it('emits each cue (line + nodeId) in order within 32 ms of its offset', () => {
    const cues = [cue(1, 0, 3), cue(2, 150, 5), cue(3, 300, 7), cue(4, 410, 9)];
    let nowMs = 0;
    let tick: (() => void) | null = null;
    const seen: Array<{ line: number; nodeId: string; lagMs: number }> = [];
    let ended = false;
    const cursor = new PlaybackCursor(
      () => nowMs,
      cues,
      455,
      ({ cue: c, lagMs }) => seen.push({ line: c.line, nodeId: c.nodeId, lagMs }),
      () => (ended = true),
      { setInterval: (fn) => ((tick = fn), 1), clearInterval: () => (tick = null) },
    );
    cursor.start();
    for (nowMs = 1; nowMs <= 600; nowMs += 8) tick?.();
    expect(seen.map((s) => s.line)).toEqual([3, 5, 7, 9]);
    expect(seen.map((s) => s.nodeId)).toEqual(['n1', 'n2', 'n3', 'n4']);
    for (const s of seen) expect(s.lagMs).toBeLessThanOrEqual(MAX_CURSOR_LAG_MS);
    expect(ended).toBe(true);
  });
});
