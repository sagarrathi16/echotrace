import type { RawTraceEvent, TraceAnalysisResult } from '@echotrace/core';

export type RunLanguage = 'javascript' | 'typescript' | 'python';

export interface RunRequest {
  type: 'run';
  id: number;
  language: RunLanguage;
  source: string;
  maxSteps: number;
  timeoutMs: number;
}

export interface WarmRequest {
  type: 'warm';
}

export type WorkerRequest = RunRequest | WarmRequest;

export interface RunResultMessage {
  type: 'result';
  id: number;
  /**
   * Flat event list. Workers never post the nested call tree: a 2,500-frame recursion would
   * overflow structured clone. The main thread rebuilds the tree iteratively with analyzeEvents().
   */
  events: RawTraceEvent[];
  error: string | null;
  /** Time spent inside the worker (instrument + execute + analyze). */
  totalMs: number;
}

export interface RunErrorMessage {
  type: 'error';
  id: number;
  kind: 'syntax' | 'too-large' | 'internal';
  message: string;
  line?: number;
  column?: number;
}

export type PyodideState = 'warming' | 'ready' | 'offline';

export interface StatusMessage {
  type: 'status';
  state: PyodideState;
  detail?: string;
  /** Stage-based warm-up progress: 20 after module import, 70 after runtime load, 100 after sandbox bootstrap. */
  progressPct?: number;
}

/** Status as stored by the main thread and shown by the Pyodide pill. */
export interface PyodideStatus {
  state: PyodideState;
  detail?: string | undefined;
  progressPct?: number | undefined;
}

export type WorkerResponse = RunResultMessage | RunErrorMessage | StatusMessage;

/** What the main thread gets back for one run (including watchdog kills). */
export interface RunOutcome {
  analysis: TraceAnalysisResult;
  error: string | null;
  /** Worker-reported processing time, or null when the watchdog killed the Worker. */
  workerMs: number | null;
  /** Wall-clock time from request to outcome on the main thread. */
  wallMs: number;
  watchdogTriggered: boolean;
}

export class RunFailure extends Error {
  readonly kind: RunErrorMessage['kind'] | 'worker';
  readonly line: number | undefined;
  readonly column: number | undefined;

  constructor(kind: RunFailure['kind'], message: string, line?: number, column?: number) {
    super(message);
    this.name = 'RunFailure';
    this.kind = kind;
    this.line = line;
    this.column = column;
  }
}
