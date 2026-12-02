import fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN_DEBOUNCE_MS, SpeechQueue } from '../src/audio/speech-queue';

function makeSynth() {
  const calls: string[] = [];
  return {
    calls,
    synth: {
      cancel: () => void calls.push('cancel'),
      speak: (u: unknown) => void calls.push(`speak:${String(u)}`),
    },
  };
}

describe('SpeechQueue', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('is OFF by default: announces text but never speaks', () => {
    const { synth, calls } = makeSynth();
    const announced: string[] = [];
    const q = new SpeechQueue({ synth, createUtterance: (t) => t, onAnnounce: (t) => announced.push(t) });
    expect(q.isSpeechEnabled).toBe(false);
    q.push('hello');
    vi.advanceTimersByTime(MIN_DEBOUNCE_MS);
    expect(announced).toEqual(['hello']);
    expect(calls).toEqual([]);
  });

  it('never debounces below 180 ms', () => {
    const announced: string[] = [];
    const q = new SpeechQueue({ debounceMs: 10, onAnnounce: (t) => announced.push(t) });
    q.push('x');
    vi.advanceTimersByTime(179);
    expect(announced).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(announced).toEqual(['x']);
  });

  it('PBT-06: K rapid steps inside 2 s emit one settled announcement and cancel() precedes every utterance', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 179 }), { minLength: 1, maxLength: 50 }), fc.boolean(), (gaps, speechOn) => {
        const { synth, calls } = makeSynth();
        const announced: string[] = [];
        const q = new SpeechQueue({ synth, createUtterance: (t) => t, onAnnounce: (t) => announced.push(t) });
        q.setSpeechEnabled(speechOn);
        const base = calls.length;
        gaps.forEach((gap, i) => {
          q.push(`step-${i}`);
          vi.advanceTimersByTime(gap);
        });
        vi.advanceTimersByTime(MIN_DEBOUNCE_MS + 1);
        expect(announced).toEqual([`step-${gaps.length - 1}`]);
        const spoken = calls.slice(base).filter((c) => c.startsWith('speak'));
        expect(spoken.length).toBe(speechOn ? 1 : 0);
        const relevant = calls.slice(base);
        relevant.forEach((c, i) => {
          if (c.startsWith('speak')) expect(relevant[i - 1]).toBe('cancel');
        });
      }),
      { numRuns: 100 },
    );
  });

  it('Mute All and disabling speech silence any utterance in flight', () => {
    const { synth, calls } = makeSynth();
    const q = new SpeechQueue({ synth, createUtterance: (t) => t, onAnnounce: () => {} });
    q.setSpeechEnabled(true);
    q.setMuteAll(true);
    expect(calls).toEqual(['cancel']);
    q.push('muted');
    vi.advanceTimersByTime(MIN_DEBOUNCE_MS);
    expect(calls.filter((c) => c.startsWith('speak'))).toEqual([]);
  });
});
