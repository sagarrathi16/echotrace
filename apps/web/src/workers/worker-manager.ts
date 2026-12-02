import { analyzeEvents } from '@echotrace/core';
import type { RawTraceEvent } from '@echotrace/core';
import { RunFailure } from './protocol';
import type { PyodideState, RunLanguage, RunOutcome, RunRequest, WorkerResponse } from './protocol';

/** Hard wall-clock ceiling enforced from the main thread (REQ-02.2). */
export const WATCHDOG_MS = 2500;
/** In-worker cooperative deadline; shorter than the watchdog so a clean halt wins when possible. */
export const COOPERATIVE_TIMEOUT_MS = 2000;
export const MAX_STEPS = 5000;

interface InFlight {
  id: number;
  language: RunLanguage;
  startedAt: number;
  timer: ReturnType<typeof setTimeout>;
  resolve: (outcome: RunOutcome) => void;
  reject: (err: Error) => void;
}

/**
 * Wraps one Worker with a main-thread circuit breaker. If a run does not
 * answer within `watchdogMs`, the Worker is terminated, a clean replacement is
 * spawned, and a synthetic TraceLimitExceeded outcome is returned.
 */
export class GuardedWorker {
  private worker: Worker;
  private inFlight: InFlight | null = null;
  private nextId = 1;
  private restarts = 0;
  private readonly statusListeners = new Set<(state: PyodideState, detail?: string) => void>();
  private disposed = false;
  private lastStatus: { state: PyodideState; detail?: string } | null = null;

  constructor(
    private readonly factory: () => Worker,
    private readonly kind: 'javascript' | 'python',
    private readonly watchdogMs: number = WATCHDOG_MS,
    private readonly onSpawn?: (worker: Worker) => void,
  ) {
    this.worker = this.spawn();
  }

  get restartCount(): number {
    return this.restarts;
  }

  onStatus(listener: (state: PyodideState, detail?: string) => void): () => void {
    this.statusListeners.add(listener);
    if (this.lastStatus) listener(this.lastStatus.state, this.lastStatus.detail);
    return () => this.statusListeners.delete(listener);
  }

  private spawn(): Worker {
    const worker = this.factory();
    worker.onmessage = (event: MessageEvent<WorkerResponse>) => this.handle(event.data);
    worker.onerror = (event) => {
      event.preventDefault();
      this.fail(new RunFailure('worker', event.message || 'Worker crashed'));
    };
    this.onSpawn?.(worker);
    return worker;
  }

  private emitStatus(state: PyodideState, detail?: string): void {
    this.lastStatus = detail === undefined ? { state } : { state, detail };
    for (const l of this.statusListeners) l(state, detail);
  }

  private handle(msg: WorkerResponse): void {
    if (msg.type === 'status') {
      this.emitStatus(msg.state, msg.detail);
      return;
    }
    const run = this.inFlight;
    if (!run || run.id !== msg.id) return; // stale reply from a replaced Worker
    clearTimeout(run.timer);
    this.inFlight = null;
    if (msg.type === 'result') {
      run.resolve({
        analysis: analyzeEvents(msg.events, { language: run.language }),
        error: msg.error,
        workerMs: msg.totalMs,
        wallMs: performance.now() - run.startedAt,
        watchdogTriggered: false,
      });
    } else {
      run.reject(new RunFailure(msg.kind, msg.message, msg.line, msg.column));
    }
  }

  private fail(err: Error): void {
    const run = this.inFlight;
    if (run) {
      clearTimeout(run.timer);
      this.inFlight = null;
      run.reject(err);
    }
    this.replaceWorker();
  }

  private replaceWorker(): void {
    if (this.disposed) return;
    this.worker.onmessage = null;
    this.worker.onerror = null;
    this.worker.terminate();
    this.restarts++;
    if (this.kind === 'python') this.emitStatus('warming', 'Restarting Python Engine after circuit breaker');
    this.worker = this.spawn();
    if (this.kind === 'python') this.worker.postMessage({ type: 'warm' });
  }

  warm(): void {
    this.worker.postMessage({ type: 'warm' });
  }

  run(language: RunLanguage, source: string): Promise<RunOutcome> {
    if (this.inFlight) return Promise.reject(new RunFailure('worker', 'A trace is already running'));
    const id = this.nextId++;
    const request: RunRequest = {
      type: 'run',
      id,
      language,
      source,
      maxSteps: MAX_STEPS,
      timeoutMs: COOPERATIVE_TIMEOUT_MS,
    };
    return new Promise<RunOutcome>((resolve, reject) => {
      const startedAt = performance.now();
      const timer = setTimeout(() => {
        if (!this.inFlight || this.inFlight.id !== id) return;
        this.inFlight = null;
        this.replaceWorker();
        resolve({
          analysis: synthesizeLimit(language, this.watchdogMs),
          error: null,
          workerMs: null,
          wallMs: performance.now() - startedAt,
          watchdogTriggered: true,
        });
      }, this.watchdogMs);
      this.inFlight = { id, language, startedAt, timer, resolve, reject };
      this.worker.postMessage(request);
    });
  }

  dispose(): void {
    this.disposed = true;
    if (this.inFlight) clearTimeout(this.inFlight.timer);
    this.inFlight = null;
    this.worker.terminate();
  }
}

/** Synthetic terminal frame for a Worker that had to be killed. */
function synthesizeLimit(language: RunLanguage, watchdogMs: number): ReturnType<typeof analyzeEvents> {
  const events: RawTraceEvent[] = [
    { seq: 1, kind: 'enter', name: '<main>', line: 1, depth: 1, timestampMs: 0 },
    {
      seq: 2,
      kind: 'limit',
      name: '<main>',
      line: 1,
      depth: 1,
      timestampMs: watchdogMs,
      detail: `TraceLimitExceeded: timeoutMs ${watchdogMs} reached (Worker terminated by watchdog)`,
    },
  ];
  return analyzeEvents(events, { language });
}

export interface TracerPool {
  js: GuardedWorker;
  python: GuardedWorker;
  dispose(): void;
}

export function createTracerPool(): TracerPool {
  const js = new GuardedWorker(
    () => new Worker(new URL('./js-tracer.worker.ts', import.meta.url), { type: 'module', name: 'js-tracer' }),
    'javascript',
  );
  const python = new GuardedWorker(
    () => new Worker(new URL('./pyodide-tracer.worker.ts', import.meta.url), { type: 'module', name: 'pyodide-tracer' }),
    'python',
  );
  return {
    js,
    python,
    dispose() {
      js.dispose();
      python.dispose();
    },
  };
}
