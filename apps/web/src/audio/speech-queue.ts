/** Minimum debounce for polite live-region updates and optional speech (REQ-04.2). */
export const MIN_DEBOUNCE_MS = 180;

export interface SpeechSynthLike {
  cancel(): void;
  speak(utterance: unknown): void;
}

export interface SpeechQueueOptions {
  debounceMs?: number;
  /** Receives each settled announcement (drives the single aria-live="polite" region). */
  onAnnounce: (text: string) => void;
  /** `window.speechSynthesis` when available. Spoken output stays OFF until enabled. */
  synth?: SpeechSynthLike | null | undefined;
  createUtterance?: (text: string) => unknown;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface SpeechQueueStats {
  announced: number;
  spoken: number;
  cancels: number;
}

/**
 * Debounces rapid step announcements. Speech synthesis is opt-in: by default
 * the queue is "Earcons Only" (live-region text only) so EchoTrace never talks
 * over NVDA / VoiceOver. When speech is enabled, speechSynthesis.cancel() is
 * always called before each utterance.
 */
export class SpeechQueue {
  private readonly debounceMs: number;
  private readonly onAnnounce: (text: string) => void;
  private readonly synth: SpeechSynthLike | null | undefined;
  private readonly createUtterance: (text: string) => unknown;
  private readonly setTimer: (fn: () => void, ms: number) => unknown;
  private readonly clearTimer: (handle: unknown) => void;
  private timer: unknown = null;
  private pending: string | null = null;
  private speechEnabled = false;
  private muteAll = false;
  readonly stats: SpeechQueueStats = { announced: 0, spoken: 0, cancels: 0 };

  constructor(options: SpeechQueueOptions) {
    this.debounceMs = Math.max(MIN_DEBOUNCE_MS, options.debounceMs ?? MIN_DEBOUNCE_MS);
    this.onAnnounce = options.onAnnounce;
    this.synth = options.synth;
    this.createUtterance = options.createUtterance ?? ((text) => new SpeechSynthesisUtterance(text));
    this.setTimer = options.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
    this.clearTimer = options.clearTimer ?? ((handle) => clearTimeout(handle as ReturnType<typeof setTimeout>));
  }

  get isSpeechEnabled(): boolean {
    return this.speechEnabled;
  }

  get isMutedAll(): boolean {
    return this.muteAll;
  }

  setSpeechEnabled(enabled: boolean): void {
    this.speechEnabled = enabled;
    if (!enabled) this.silence();
  }

  setMuteAll(muted: boolean): void {
    this.muteAll = muted;
    if (muted) this.silence();
  }

  /** Stop any utterance in flight. */
  private silence(): void {
    if (this.synth) {
      this.synth.cancel();
      this.stats.cancels++;
    }
  }

  /** Queue an announcement; only the last one inside the debounce window is emitted. */
  push(text: string): void {
    this.pending = text;
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = this.setTimer(() => this.flush(), this.debounceMs);
  }

  flush(): void {
    if (this.timer !== null) {
      this.clearTimer(this.timer);
      this.timer = null;
    }
    const text = this.pending;
    this.pending = null;
    if (text === null) return;
    this.stats.announced++;
    this.onAnnounce(text);
    if (this.speechEnabled && !this.muteAll && this.synth) {
      this.synth.cancel();
      this.stats.cancels++;
      this.synth.speak(this.createUtterance(text));
      this.stats.spoken++;
    }
  }

  dispose(): void {
    if (this.timer !== null) this.clearTimer(this.timer);
    this.timer = null;
    this.pending = null;
  }
}
