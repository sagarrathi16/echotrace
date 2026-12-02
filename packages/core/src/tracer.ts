import type { RawTraceEvent, TraceLimits } from './types.js';
import { DEFAULT_TRACE_LIMITS } from './types.js';

/**
 * Sentinel thrown when maxSteps / timeoutMs is reached. Instrumented `catch`
 * blocks re-throw it unconditionally, and every tracer hook keeps throwing it
 * once the limit has been hit, so user code cannot swallow the halt.
 */
export class TraceLimitExceededError extends Error {
  readonly __isEchoTraceLimit = true as const;
  readonly reason: 'maxSteps' | 'timeoutMs';

  constructor(reason: 'maxSteps' | 'timeoutMs', message: string) {
    super(message);
    this.name = 'TraceLimitExceeded';
    this.reason = reason;
  }
}

export function isTraceLimitError(err: unknown): boolean {
  return typeof err === 'object' && err !== null && (err as { __isEchoTraceLimit?: unknown }).__isEchoTraceLimit === true;
}

/** Runtime object exposed to instrumented code as `__et`. */
export interface Tracer {
  enter(name: string, line: number): void;
  exit(name: string, line: number): void;
  tick(name: string, line: number): void;
  thr(name: string, line: number, err: unknown): void;
  isLimit(err: unknown): boolean;
  /** Host-initiated halt (for example a sandbox wall-clock timeout). Records a terminal limit event and returns the sentinel. */
  halt(reason: 'maxSteps' | 'timeoutMs', name: string, line: number): TraceLimitExceededError;
  readonly events: RawTraceEvent[];
  /** Counted steps (enter + exit + loopTick), excluding the terminal limit marker. */
  readonly steps: number;
  readonly limited: boolean;
  readonly limitError: TraceLimitExceededError | null;
}

export function createTracer(
  limits: TraceLimits = DEFAULT_TRACE_LIMITS,
  now: () => number = () => Date.now(),
): Tracer {
  const events: RawTraceEvent[] = [];
  const startMs = now();
  let steps = 0;
  let depth = 0;
  let limitError: TraceLimitExceededError | null = null;
  let lastThrown: unknown = undefined;
  let lastThrownDetail: string | undefined;

  const push = (kind: RawTraceEvent['kind'], name: string, line: number, eventDepth: number, detail?: string): void => {
    const ev: RawTraceEvent = {
      seq: events.length + 1,
      kind,
      name,
      line,
      depth: eventDepth,
      timestampMs: now() - startMs,
    };
    if (detail !== undefined) ev.detail = detail;
    events.push(ev);
  };

  const markLimit = (reason: 'maxSteps' | 'timeoutMs', name: string, line: number): TraceLimitExceededError => {
    const message =
      reason === 'maxSteps'
        ? `TraceLimitExceeded: maxSteps ${limits.maxSteps} reached`
        : `TraceLimitExceeded: timeoutMs ${limits.timeoutMs} reached`;
    limitError = new TraceLimitExceededError(reason, message);
    push('limit', name, line, Math.max(1, depth), message);
    return limitError;
  };

  const guard = (name: string, line: number): void => {
    if (limitError) throw limitError;
    if (steps >= limits.maxSteps) throw markLimit('maxSteps', name, line);
    if (now() - startMs > limits.timeoutMs) throw markLimit('timeoutMs', name, line);
  };

  const tracer: Tracer = {
    enter(name, line) {
      guard(name, line);
      lastThrownDetail = undefined;
      steps++;
      depth++;
      push('enter', name, line, depth);
    },
    tick(name, line) {
      guard(name, line);
      lastThrownDetail = undefined;
      steps++;
      push('loopTick', name, line, Math.max(1, depth));
    },
    exit(name, line) {
      if (limitError) return;
      if (steps >= limits.maxSteps) {
        markLimit('maxSteps', name, line);
        return;
      }
      steps++;
      push('exit', name, line, Math.max(1, depth));
      depth = Math.max(0, depth - 1);
    },
    thr(name, line, err) {
      if (limitError || isTraceLimitError(err)) return;
      if (lastThrown === err) return;
      const detail =
        err instanceof Error ? `${err.name}: ${err.message}` : typeof err === 'string' ? err : safeString(err);
      // The same error propagating through several frames (or arriving from another realm) is recorded once.
      if (lastThrownDetail === detail) return;
      lastThrown = err;
      lastThrownDetail = detail;
      push('throw', name, line, Math.max(1, depth), detail);
    },
    isLimit: isTraceLimitError,
    halt(reason, name, line) {
      return limitError ?? markLimit(reason, name, line);
    },
    get events() {
      return events;
    },
    get steps() {
      return steps;
    },
    get limited() {
      return limitError !== null;
    },
    get limitError() {
      return limitError;
    },
  };
  return tracer;
}

function safeString(value: unknown): string {
  try {
    return String(value);
  } catch {
    return '[unprintable error]';
  }
}
