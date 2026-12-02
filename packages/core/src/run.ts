import { analyzeEvents } from './analyzer.js';
import { instrumentSource } from './instrumentor.js';
import { createTracer, isTraceLimitError } from './tracer.js';
import type { Tracer } from './tracer.js';
import { DEFAULT_TRACE_LIMITS } from './types.js';
import type { RawTraceEvent, TraceAnalysisResult, TraceLimits } from './types.js';

export interface RunOptions {
  language: 'typescript' | 'javascript';
  limits?: TraceLimits;
  now?: () => number;
  /**
   * Host-provided executor. It must evaluate `code` with the tracer bound to
   * the name `__et` inside the host's own sandbox (Worker `new Function` in the
   * browser, `node:vm` in the MCP server). Core itself never evaluates code.
   */
  execute: (code: string, tracer: Tracer) => void;
}

export interface RunResult {
  analysis: TraceAnalysisResult;
  events: RawTraceEvent[];
  /** Non-limit error thrown by user code, if any. */
  error: string | null;
  instrumentMs: number;
  executeMs: number;
  totalMs: number;
}

/** Instrument, execute through the host sandbox, and analyze. Always terminates within the limits. */
export async function runInstrumentedJs(source: string, options: RunOptions): Promise<RunResult> {
  const limits = options.limits ?? DEFAULT_TRACE_LIMITS;
  const now = options.now ?? (() => Date.now());
  const t0 = now();
  const instrumented = await instrumentSource(source, options.language, limits);
  const t1 = now();

  const tracer = createTracer(limits, now);
  let error: string | null = null;
  try {
    tracer.enter('<main>', 1);
    options.execute(instrumented.code, tracer);
  } catch (err) {
    if (!isTraceLimitError(err)) {
      tracer.thr('<main>', 1, err);
      error = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    }
  } finally {
    tracer.exit('<main>', 1);
  }
  const t2 = now();

  const analysis = analyzeEvents(tracer.events, { language: options.language, limits });
  return {
    analysis,
    events: tracer.events,
    error,
    instrumentMs: t1 - t0,
    executeMs: t2 - t1,
    totalMs: now() - t0,
  };
}
