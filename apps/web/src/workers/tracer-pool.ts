import { GuardedWorker } from './worker-manager';
// Vite `?worker` bundles each Worker statically (REQ-01.1, architecture section 3.4).
import JsTracerWorker from './js-tracer.worker?worker';
import PyodideTracerWorker from './pyodide-tracer.worker?worker';

export interface TracerPool {
  js: GuardedWorker;
  python: GuardedWorker;
  dispose(): void;
}

/** One guarded Worker per engine. Kept apart from worker-manager.ts so that file stays unit-testable in Node. */
export function createTracerPool(): TracerPool {
  const js = new GuardedWorker(() => new JsTracerWorker({ name: 'js-tracer' }), 'javascript');
  const python = new GuardedWorker(() => new PyodideTracerWorker({ name: 'pyodide-tracer' }), 'python');
  return {
    js,
    python,
    dispose() {
      js.dispose();
      python.dispose();
    },
  };
}
