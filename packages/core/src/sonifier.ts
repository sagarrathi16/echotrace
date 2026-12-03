import { flattenTree } from './analyzer.js';
import type { AudioTimbre, CallTreeNode, SonificationCue, SonificationSchedule, TraceAnalysisResult } from './types.js';
import { DEFAULT_TRACE_LIMITS } from './types.js';

const C4_HZ = 261.63;
const PENTATONIC_SEMITONES = [0, 3, 5, 7, 10] as const;
const MAX_FREQUENCY_HZ = 5999;

/** Hard simultaneous-voice cap (mono-safe, clip-safe). */
export const MAX_POLYPHONY = 3;
/** Healthy shallow frames never exceed this gain. */
export const HEALTHY_GAIN_MAX = 0.12;
/** Pulse-rate ceiling for hotspot bursts. */
export const MAX_PULSE_RATE_HZ = 18;
/** Gap between Run A and Run B in A/B diff playback. */
export const DIFF_GAP_MS = 300;
/** Upper bound on cues per schedule so huge profiles stay playable. */
export const MAX_CUES = 160;

/**
 * C-minor pentatonic pitch for a call depth. Strictly increasing in depth for
 * all depths >= 1 (a +2 Hz/level micro-step takes over once the 48-semitone
 * clamp is reached at depth 21) and always below 6000 Hz for depth <= 128.
 */
export function baseFrequencyHz(depth: number): number {
  const d = Math.max(1, Math.floor(depth));
  const octave = Math.floor((d - 1) / 5);
  const degree = (d - 1) % 5;
  const semitones = Math.min(48, 12 * octave + (PENTATONIC_SEMITONES[degree] as number));
  let hz = C4_HZ * 2 ** (semitones / 12);
  if (d > 21) hz += 2 * (d - 21);
  return Math.min(MAX_FREQUENCY_HZ, hz);
}

export interface PulseDensity {
  pulseCount: number;
  pulseRateHz: number;
}

/** Hot-loop pulse burst density. Monotonically non-decreasing in loopTicks. */
export function computePulseDensity(loopTicks: number, hotspotThreshold: number = DEFAULT_TRACE_LIMITS.hotspotLoopThreshold): PulseDensity {
  if (loopTicks < hotspotThreshold) return { pulseCount: 1, pulseRateHz: 0 };
  const t = Math.max(1, loopTicks);
  return {
    pulseCount: Math.min(8, 2 + Math.floor(Math.log2(t))),
    pulseRateHz: Math.min(MAX_PULSE_RATE_HZ, 4 + 0.5 * Math.min(t, 28)),
  };
}

export function isHealthyShallow(node: CallTreeNode): boolean {
  return !node.isHotspot && node.exception === null && !node.limitExceeded && node.depth <= 2;
}

function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value));
}

interface Placed {
  node: CallTreeNode;
  siblingIndex: number;
  siblingCount: number;
}

function placeNodes(roots: readonly CallTreeNode[]): Placed[] {
  const out: Placed[] = [];
  const work: Placed[] = [];
  for (let i = roots.length - 1; i >= 0; i--) work.push({ node: roots[i] as CallTreeNode, siblingIndex: i, siblingCount: roots.length });
  while (work.length > 0) {
    const p = work.pop() as Placed;
    out.push(p);
    const kids = p.node.children;
    for (let i = kids.length - 1; i >= 0; i--) {
      work.push({ node: kids[i] as CallTreeNode, siblingIndex: i, siblingCount: kids.length });
    }
  }
  return out;
}

function panFor(siblingIndex: number, siblingCount: number): number {
  if (siblingCount <= 1) return 0;
  return clamp((siblingIndex / Math.max(1, siblingCount - 1) - 0.5) * 0.9, -0.45, 0.45);
}

const isAnomaly = (n: CallTreeNode): boolean => n.isHotspot || n.exception !== null || n.limitExceeded;

function selectPlaced(all: Placed[]): Placed[] {
  if (all.length <= MAX_CUES) return all;
  const keep = new Set<Placed>();
  for (const p of all) if (isAnomaly(p.node) && keep.size < MAX_CUES) keep.add(p);
  for (const p of all) {
    if (keep.size >= MAX_CUES) break;
    keep.add(p);
  }
  return all.filter((p) => keep.has(p));
}

/**
 * Anomaly-first, mono-safe sonification schedule. Healthy shallow frames are a
 * soft sine pluck; depth raises pitch; hotspots become sawtooth pulse bursts;
 * exceptions and limit halts play a descending discordant chime. Every cue
 * carries `line` and `nodeId` for the beat-synced cursor, and offsets never
 * decrease.
 */
export function sonifyAnalysis(result: TraceAnalysisResult): SonificationSchedule {
  const placed = selectPlaced(placeNodes(result.rootNodes));
  const cues: SonificationCue[] = [];
  let offsetMs = 0;
  let seq = 0;

  for (const { node, siblingIndex, siblingCount } of placed) {
    seq++;
    const line = Math.max(1, node.line);
    const pan = panFor(siblingIndex, siblingCount);
    const common = { nodeId: node.id, line, seqStart: seq, depth: node.depth, stereoPan: pan };

    if (node.exception !== null || node.limitExceeded) {
      const label = node.limitExceeded ? 'TraceLimitExceeded' : (node.exception as string);
      const caption = `Halt: ${label} in ${node.name}, line ${line}`;
      const steps: Array<[number, number]> = [
        [466.16, 329.63],
        [329.63, 277.18],
      ];
      for (const [from, to] of steps) {
        cues.push({
          ...common,
          offsetMs,
          durationMs: 160,
          baseFrequencyHz: from,
          endFrequencyHz: to,
          timbre: 'sawtooth',
          pulseCount: 1,
          pulseRateHz: 0,
          gain: 0.34,
          isHaltChime: true,
          caption,
        });
        offsetMs += 160;
      }
      offsetMs += 40;
      continue;
    }

    const base = baseFrequencyHz(node.depth);
    let timbre: AudioTimbre;
    let gain: number;
    let density: PulseDensity = { pulseCount: 1, pulseRateHz: 0 };
    let durationMs: number;
    let caption: string;

    if (node.isHotspot) {
      timbre = 'sawtooth';
      const effectiveTicks = Math.max(node.loopTicks, DEFAULT_TRACE_LIMITS.hotspotLoopThreshold);
      density = computePulseDensity(effectiveTicks);
      gain = clamp(0.24 + Math.min(0.1, node.loopTicks / 280), 0.24, 0.34);
      durationMs = clamp(Math.round((density.pulseCount / Math.max(1, density.pulseRateHz)) * 1000), 180, 700);
      caption = `Hotspot: ${node.name}, ${node.loopTicks} loop ${node.loopTicks === 1 ? 'tick' : 'ticks'}, line ${line}`;
    } else if (node.depth >= 3) {
      timbre = 'triangle';
      gain = clamp(0.14 + Math.min(0.06, (node.depth - 3) * 0.01), 0.14, 0.2);
      durationMs = 90;
      caption = `${node.name}, depth ${node.depth}, line ${line}`;
    } else {
      timbre = 'sine';
      gain = 0.1;
      durationMs = 45;
      caption = `${node.name}, depth ${node.depth}, line ${line}`;
    }

    cues.push({
      ...common,
      offsetMs,
      durationMs,
      baseFrequencyHz: base,
      endFrequencyHz: base,
      timbre,
      pulseCount: density.pulseCount,
      pulseRateHz: density.pulseRateHz,
      gain,
      isHaltChime: false,
      caption,
    });
    offsetMs += Math.max(110, durationMs + 40);
  }

  const last = cues[cues.length - 1];
  return {
    totalDurationMs: last ? last.offsetMs + last.durationMs : 0,
    maxPolyphony: Math.min(MAX_POLYPHONY, computeMaxOverlap(cues)),
    cues,
  };
}

export function computeMaxOverlap(cues: readonly SonificationCue[]): number {
  const points: Array<[number, number]> = [];
  for (const c of cues) {
    points.push([c.offsetMs, 1]);
    points.push([c.offsetMs + c.durationMs, -1]);
  }
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let active = 0;
  let max = 0;
  for (const [, delta] of points) {
    active += delta;
    max = Math.max(max, active);
  }
  return max;
}

/** Run A, then a silent gap, then Run B (default 300 ms). */
export function scheduleDiffPlayback(a: SonificationSchedule, b: SonificationSchedule, gapMs: number = DIFF_GAP_MS): SonificationSchedule & { runBStartMs: number } {
  const runBStartMs = a.totalDurationMs + gapMs;
  const cues: SonificationCue[] = [
    ...a.cues.map((c) => ({ ...c, run: 'A' as const })),
    ...b.cues.map((c) => ({ ...c, run: 'B' as const, offsetMs: c.offsetMs + runBStartMs })),
  ];
  return {
    cues,
    runBStartMs,
    totalDurationMs: runBStartMs + b.totalDurationMs,
    maxPolyphony: Math.min(MAX_POLYPHONY, Math.max(a.maxPolyphony, b.maxPolyphony)),
  };
}

/** Used by tests / MCP for quick structural checks. */
export function countAnomalies(result: TraceAnalysisResult): number {
  return flattenTree(result.rootNodes).filter(isAnomaly).length;
}
