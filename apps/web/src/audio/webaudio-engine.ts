import type { SonificationCue, SonificationSchedule } from '@echotrace/core';
import type { CursorEvent } from './cursor';
import { PlaybackCursor } from './cursor';

/** Signal chain (REQ-03.3): voices -> bus -> lowpass 2400 Hz -> compressor -> master -> analyser -> destination. */
export interface AudioGraph {
  ctx: BaseAudioContext;
  input: GainNode;
  analyser: AnalyserNode;
  master: GainNode;
}

export const LOWPASS_HZ = 2400;
const LOOKAHEAD_S = 0.06;

export function buildGraph(ctx: BaseAudioContext): AudioGraph {
  const input = ctx.createGain();
  const lowpass = ctx.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = LOWPASS_HZ;
  lowpass.Q.value = 0.707;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -3;
  compressor.knee.value = 0;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.1;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 1024;
  analyser.smoothingTimeConstant = 0.55;
  const master = ctx.createGain();
  master.gain.value = 1;
  // The analyser sits after the master gain so Mute All visibly flattens the sonar waveform.
  input.connect(lowpass);
  lowpass.connect(compressor);
  compressor.connect(master);
  master.connect(analyser);
  analyser.connect(ctx.destination);
  return { ctx, input, analyser, master };
}

function scheduleVoice(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cue: SonificationCue,
  start: number,
  durationS: number,
): void {
  const osc = ctx.createOscillator();
  osc.type = cue.timbre;
  osc.frequency.setValueAtTime(cue.baseFrequencyHz, start);
  if (cue.endFrequencyHz !== cue.baseFrequencyHz) {
    osc.frequency.exponentialRampToValueAtTime(cue.endFrequencyHz, start + durationS);
  }
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  // Attack long enough for low-pitched plucks to actually reach `cue.gain` (still click-free).
  const attackS = Math.max(0.004, Math.min(0.012, durationS * 0.25));
  env.gain.linearRampToValueAtTime(cue.gain, start + attackS);
  env.gain.exponentialRampToValueAtTime(0.0001, start + durationS);
  // Pan is strictly additive; pitch, timbre and pulse rate carry all information in mono.
  const pan = ctx.createStereoPanner();
  pan.pan.value = Math.max(-0.45, Math.min(0.45, cue.stereoPan));
  osc.connect(env);
  env.connect(pan);
  pan.connect(destination);
  osc.start(start);
  osc.stop(start + durationS + 0.02);
}

/** Schedule every pulse of every cue on `ctx`, relative to `startTime` (seconds). */
export function scheduleCues(
  ctx: BaseAudioContext,
  destination: AudioNode,
  cues: readonly SonificationCue[],
  startTime: number,
): void {
  for (const cue of cues) {
    const base = startTime + cue.offsetMs / 1000;
    if (cue.pulseCount > 1 && cue.pulseRateHz > 0) {
      const interval = 1 / cue.pulseRateHz;
      const pulseDur = Math.min(0.06, interval * 0.7);
      for (let p = 0; p < cue.pulseCount; p++) scheduleVoice(ctx, destination, cue, base + p * interval, pulseDur);
    } else {
      scheduleVoice(ctx, destination, cue, base, cue.durationMs / 1000);
    }
  }
}

export interface RenderStats {
  channels: number;
  durationMs: number;
  left: { peak: number; rms: number };
  right: { peak: number; rms: number };
  /** (L + R) / 2: what a single laptop speaker plays. */
  mono: { peak: number; rms: number };
}

function stats(data: Float32Array): { peak: number; rms: number } {
  let peak = 0;
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i] as number;
    const a = Math.abs(v);
    if (a > peak) peak = a;
    sum += v * v;
  }
  return { peak, rms: data.length > 0 ? Math.sqrt(sum / data.length) : 0 };
}

/** Render cues through the real graph on an OfflineAudioContext and measure levels (stereo + mono downmix). */
export async function renderCuesOffline(cues: readonly SonificationCue[], sampleRate = 44_100): Promise<RenderStats> {
  const first = cues.reduce((m, c) => Math.min(m, c.offsetMs), Number.POSITIVE_INFINITY);
  const shift = Number.isFinite(first) ? first : 0;
  const rebased = cues.map((c) => ({ ...c, offsetMs: c.offsetMs - shift }));
  const totalMs = rebased.reduce((m, c) => Math.max(m, c.offsetMs + c.durationMs), 0) + 250;
  const ctx = new OfflineAudioContext(2, Math.ceil((totalMs / 1000) * sampleRate), sampleRate);
  const graph = buildGraph(ctx);
  scheduleCues(ctx, graph.input, rebased, 0);
  const buffer = await ctx.startRendering();
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);
  const mono = new Float32Array(left.length);
  for (let i = 0; i < left.length; i++) mono[i] = ((left[i] as number) + (right[i] as number)) / 2;
  return { channels: buffer.numberOfChannels, durationMs: totalMs, left: stats(left), right: stats(right), mono: stats(mono) };
}

export interface PlayHandlers {
  onCue: (event: CursorEvent) => void;
  onEnd: () => void;
}

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private graph: AudioGraph | null = null;
  private muted = false;
  private session: { gain: GainNode; cursor: PlaybackCursor; t0: number } | null = null;

  get analyser(): AnalyserNode | null {
    return this.graph?.analyser ?? null;
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  /** Milliseconds since the current playback started (audio clock), or 0 when idle. */
  elapsedMs(): number {
    if (!this.ctx || !this.session) return 0;
    return (this.ctx.currentTime - this.session.t0) * 1000;
  }

  private async ensure(): Promise<AudioGraph> {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new Ctor({ latencyHint: 'interactive' });
      this.graph = buildGraph(this.ctx);
      this.graph.master.gain.value = this.muted ? 0 : 1;
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.graph as AudioGraph;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.graph) {
      this.graph.master.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.01);
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  async play(schedule: SonificationSchedule, handlers: PlayHandlers): Promise<void> {
    this.stop();
    const graph = await this.ensure();
    const ctx = graph.ctx as AudioContext;
    const t0 = ctx.currentTime + LOOKAHEAD_S;
    const gain = ctx.createGain();
    gain.connect(graph.input);
    scheduleCues(ctx, gain, schedule.cues, t0);
    const cursor = new PlaybackCursor(
      () => (ctx.currentTime - t0) * 1000,
      schedule.cues,
      schedule.totalDurationMs,
      handlers.onCue,
      () => {
        this.session = null;
        gain.disconnect();
        handlers.onEnd();
      },
    );
    this.session = { gain, cursor, t0 };
    cursor.start();
  }

  /** Immediate single-cue earcon (keyboard stepping). */
  async playCue(cue: SonificationCue): Promise<void> {
    const graph = await this.ensure();
    const ctx = graph.ctx as AudioContext;
    scheduleCues(ctx, graph.input, [{ ...cue, offsetMs: 0 }], ctx.currentTime + 0.01);
  }

  stop(): void {
    if (!this.session || !this.ctx) return;
    const { gain, cursor } = this.session;
    cursor.stop();
    gain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.01);
    setTimeout(() => gain.disconnect(), 120);
    this.session = null;
  }

  dispose(): void {
    this.stop();
    void this.ctx?.close();
    this.ctx = null;
    this.graph = null;
  }
}
