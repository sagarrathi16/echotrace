/**
 * @echotrace/core shared types. Zero-DOM, zero-Node.
 */

export type TraceLanguage = 'typescript' | 'javascript' | 'python';

export type TraceEventKind = 'enter' | 'exit' | 'loopTick' | 'throw' | 'limit';

export interface TraceLimits {
  /** Editable code limit: 128 KiB. */
  readonly maxSourceBytes: number;
  /** Read-only profile / stack-log limit: 5 MiB. */
  readonly maxProfileBytes: number;
  /** Maximum nodes in any call tree built from a profile or log. */
  readonly maxTreeNodes: number;
  readonly maxSteps: number;
  readonly timeoutMs: number;
  /** A frame with `loopTicks >= hotspotLoopThreshold` is a hotspot. */
  readonly hotspotLoopThreshold: number;
}

/** Read-only profile / stack-log limits (strict JSON.parse only, no eval). */
export const MAX_PROFILE_BYTES = 5_242_880;
export const MAX_TREE_NODES = 5_000;

export const DEFAULT_TRACE_LIMITS: TraceLimits = Object.freeze({
  maxSourceBytes: 131_072,
  maxProfileBytes: MAX_PROFILE_BYTES,
  maxTreeNodes: MAX_TREE_NODES,
  maxSteps: 5_000,
  timeoutMs: 2_500,
  hotspotLoopThreshold: 8,
});
/**
 * Nested call trees are capped at this depth. Deeper frames are folded into their depth-capped
 * ancestor (see TraceAnalysisResult.elidedFrames), so runaway recursion (thousands of frames) can
 * never overflow JSON / structured clone / schema recursion. maxDepth still reports the true peak.
 */
export const MAX_TREE_DEPTH = 256;
/** An N+1 pattern needs this many same-named sibling calls under one parent. */
export const N_PLUS_ONE_SIBLING_THRESHOLD = 4;

export interface RawTraceEvent {
  seq: number;
  kind: TraceEventKind;
  name: string;
  line: number;
  column?: number;
  depth: number;
  timestampMs: number;
  detail?: string;
}

export interface CallTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  line: number;
  depth: number;
  selfSteps: number;
  totalSteps: number;
  loopTicks: number;
  isHotspot: boolean;
  exception: string | null;
  limitExceeded: boolean;
  children: CallTreeNode[];
}

export interface TraceAnalysisResult {
  language: TraceLanguage;
  /** Number of counted trace steps (excludes the terminal `limit` marker). */
  totalEvents: number;
  maxDepth: number;
  hotspotCount: number;
  haltedByLimit: boolean;
  hasException: boolean;
  /** Frames deeper than MAX_TREE_DEPTH folded into their capped ancestor (0 when none). */
  elidedFrames?: number;
  rootNodes: CallTreeNode[];
  hotspotFrames: CallTreeNode[];
  diagnosticSummary: string;
}

export type AudioTimbre = 'sine' | 'triangle' | 'sawtooth';

export interface SonificationCue {
  nodeId: string;
  /** Source line >= 1 driving the beat-synced editor / radar / treegrid cursor. */
  line: number;
  seqStart: number;
  offsetMs: number;
  durationMs: number;
  depth: number;
  baseFrequencyHz: number;
  endFrequencyHz: number;
  timbre: AudioTimbre;
  pulseCount: number;
  pulseRateHz: number;
  stereoPan: number;
  gain: number;
  isHaltChime: boolean;
  caption: string;
  /** Present only on A/B diff playback schedules. */
  run?: 'A' | 'B';
}

export interface SonificationSchedule {
  totalDurationMs: number;
  maxPolyphony: number;
  cues: SonificationCue[];
}

export interface TraceDiffResult {
  stepDelta: number;
  stepDeltaPct: number;
  hotspotDelta: number;
  maxDepthDelta: number;
  depthDelta: number;
  haltDelta: number;
  haltedResolved: boolean;
  summary: string;
}

export interface AriaTreeRowSpec {
  id: string;
  name: string;
  line: number;
  ariaLevel: number;
  ariaPosInSet: number;
  ariaSetSize: number;
  ariaExpanded?: boolean;
  hasChildren: boolean;
  isHotspot: boolean;
  role: 'row';
  cells: ['Frame', 'Depth', 'Hotspot/Ticks', 'Status'];
  values: [string, string, string, string];
  /** Present only on the synthetic "+ K remaining frames" row that stands in for folded siblings. */
  fold?: { parentId: string; hiddenCount: number; firstHiddenId: string };
}

export type AriaViolationCode =
  | 'INVALID_LEVEL'
  | 'INVALID_POSINSET'
  | 'NON_MONOTONIC_DEPTH'
  | 'MISSING_EXPANDED_STATE'
  | 'ASSERTIVE_LIVE_FORBIDDEN'
  | 'LIVE_DEBOUNCE_TOO_SHORT'
  | 'SPEECH_CANCEL_REQUIRED';

export interface AriaInvariantReport {
  valid: boolean;
  violations: Array<{
    code: AriaViolationCode;
    nodeId?: string;
    message: string;
  }>;
}

export interface AriaInvariantConfig {
  livePoliteness?: string;
  debounceMs?: number;
  cancelsSpeech?: boolean;
}
