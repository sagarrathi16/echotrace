/// <reference lib="webworker" />
import type { Tracer } from '@echotrace/core';
import { DEFAULT_TRACE_LIMITS, InstrumentSyntaxError, SourceTooLargeError, runInstrumentedJs } from '@echotrace/core';
import type { RunRequest, WorkerResponse } from './protocol';

declare const self: DedicatedWorkerGlobalScope;

// Capture the one host API we need, then remove every network / escape surface
// from the global scope BEFORE any user code can run.
const rawPost = self.postMessage.bind(self) as (message: unknown) => void;
const post = (message: WorkerResponse): void => rawPost(message);

const SHADOWED = [
  'fetch',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'importScripts',
  'navigator',
  'self',
  'globalThis',
  'postMessage',
  'close',
  'Worker',
  'SharedWorker',
] as const;

for (const name of [...SHADOWED, 'WebTransport', 'BroadcastChannel']) {
  if (name === 'self' || name === 'globalThis') continue;
  try {
    Object.defineProperty(self, name, { value: undefined, writable: false, configurable: false });
  } catch {
    /* property not present or not configurable in this engine */
  }
}

function execute(code: string, tracer: Tracer): void {
  // `new Function` is confined to this Worker; it never runs on the main thread.
  const fn = new Function('__et', ...SHADOWED, `"use strict";${code}`);
  fn(tracer, ...SHADOWED.map(() => undefined));
}

async function handleRun(req: RunRequest): Promise<void> {
  if (req.language === 'python') {
    post({ type: 'error', id: req.id, kind: 'internal', message: 'Python runs in the Pyodide Worker' });
    return;
  }
  try {
    const result = await runInstrumentedJs(req.source, {
      language: req.language,
      limits: { ...DEFAULT_TRACE_LIMITS, maxSteps: req.maxSteps, timeoutMs: req.timeoutMs },
      now: () => performance.now(),
      execute,
    });
    post({
      type: 'result',
      id: req.id,
      events: result.events,
      error: result.error,
      totalMs: result.totalMs,
    });
  } catch (err) {
    if (err instanceof InstrumentSyntaxError) {
      post({ type: 'error', id: req.id, kind: 'syntax', message: err.message, line: err.line, column: err.column });
    } else if (err instanceof SourceTooLargeError) {
      post({ type: 'error', id: req.id, kind: 'too-large', message: err.message });
    } else {
      post({ type: 'error', id: req.id, kind: 'internal', message: err instanceof Error ? err.message : String(err) });
    }
  }
}

self.onmessage = (event: MessageEvent<RunRequest | { type: 'warm' }>) => {
  const msg = event.data;
  if (msg.type === 'run') void handleRun(msg);
};
