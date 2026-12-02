/// <reference lib="webworker" />
import type { RawTraceEvent } from '@echotrace/core';
import { utf8ByteLength } from '@echotrace/core';
import type { RunRequest, WorkerResponse } from './protocol';
import BOOTSTRAP from './sys_tracer.py?raw';

declare const self: DedicatedWorkerGlobalScope;

/** Pinned Pyodide release served by jsDelivr (ESM build). */
export const PYODIDE_VERSION = 'v314.0.8';
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/${PYODIDE_VERSION}/full/`;
const WARM_TIMEOUT_MS = 60_000;
const MAX_SOURCE_BYTES = 131_072;

const post = (message: WorkerResponse): void => self.postMessage(message);

/** Warm-up stages (REQ-02.1). Percentages are stage-based, not byte-based. */
export const WARM_PROGRESS = { start: 0, moduleImported: 20, runtimeLoaded: 70, bootstrapped: 100 } as const;

type RunUserCode = (source: string, maxSteps: number, timeoutMs: number) => string;
let runUserCode: RunUserCode | null = null;
let warming: Promise<void> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms} ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err: unknown) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function warm(): Promise<void> {
  if (warming) return warming;
  warming = (async () => {
    post({ type: 'status', state: 'warming', progressPct: WARM_PROGRESS.start, detail: `Loading Pyodide ${PYODIDE_VERSION}` });
    try {
      const mod = (await withTimeout(import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`), WARM_TIMEOUT_MS, 'Pyodide module import')) as {
        loadPyodide: (options: { indexURL: string }) => Promise<{
          runPython: (code: string) => unknown;
          globals: { get: (name: string) => unknown };
        }>;
      };
      post({ type: 'status', state: 'warming', progressPct: WARM_PROGRESS.moduleImported, detail: 'Pyodide module imported' });
      const pyodide = await withTimeout(mod.loadPyodide({ indexURL: INDEX_URL }), WARM_TIMEOUT_MS, 'Pyodide runtime load');
      post({ type: 'status', state: 'warming', progressPct: WARM_PROGRESS.runtimeLoaded, detail: 'Pyodide runtime loaded' });
      pyodide.runPython(BOOTSTRAP);
      runUserCode = pyodide.globals.get('run_user_code') as RunUserCode;
      post({ type: 'status', state: 'ready', progressPct: WARM_PROGRESS.bootstrapped, detail: `Pyodide ${PYODIDE_VERSION}` });
    } catch (err) {
      runUserCode = null;
      post({ type: 'status', state: 'offline', detail: err instanceof Error ? err.message : String(err) });
    }
  })();
  return warming;
}

interface PyTracePayload {
  events: Array<[RawTraceEvent['kind'], string, number, number, string | null]>;
  steps: number;
  error: string | null;
}

function handleRun(req: RunRequest): void {
  if (!runUserCode) {
    post({ type: 'error', id: req.id, kind: 'internal', message: 'Python Engine is offline or still warming' });
    return;
  }
  if (utf8ByteLength(req.source) > MAX_SOURCE_BYTES) {
    post({ type: 'error', id: req.id, kind: 'too-large', message: `Source exceeds maxSourceBytes ${MAX_SOURCE_BYTES}` });
    return;
  }
  const started = performance.now();
  try {
    const payload = JSON.parse(runUserCode(req.source, req.maxSteps, req.timeoutMs)) as PyTracePayload;
    const events: RawTraceEvent[] = payload.events.map(([kind, name, line, depth, detail], i) => {
      const ev: RawTraceEvent = { seq: i + 1, kind, name, line, depth, timestampMs: 0 };
      if (detail !== null) ev.detail = detail;
      return ev;
    });
    post({
      type: 'result',
      id: req.id,
      events,
      error: payload.error,
      totalMs: performance.now() - started,
    });
  } catch (err) {
    post({ type: 'error', id: req.id, kind: 'internal', message: err instanceof Error ? err.message : String(err) });
  }
}

self.onmessage = (event: MessageEvent<RunRequest | { type: 'warm' }>) => {
  const msg = event.data;
  if (msg.type === 'warm') void warm();
  else if (msg.type === 'run') handleRun(msg);
};
