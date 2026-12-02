import type { Tracer } from '@echotrace/core';
import { createContext, runInContext } from 'node:vm';

/**
 * In-context bridge. The host tracer is only reachable through functions that
 * take and return primitives, and every error thrown into user code is created
 * inside the sandbox realm, so user code never receives a host object whose
 * `.constructor` chain could reach the host `Function`.
 */
const BRIDGE = `(function (h) {
  var mk = function (message) {
    var e = new Error(message);
    e.name = 'TraceLimitExceeded';
    e.__isEchoTraceLimit = true;
    return e;
  };
  var describe = function (e) {
    try { return (e && e.name ? e.name : 'Error') + ': ' + (e && e.message !== undefined ? e.message : String(e)); }
    catch (_) { return 'Error: [unprintable]'; }
  };
  var isLimit = function (e) { return !!e && e.__isEchoTraceLimit === true; };
  Object.defineProperty(globalThis, '__et', {
    value: Object.freeze({
      enter: function (n, l) { var m = h.enter(n, l); if (m) throw mk(m); },
      tick: function (n, l) { var m = h.tick(n, l); if (m) throw mk(m); },
      exit: function (n, l) { h.exit(n, l); },
      thr: function (n, l, e) { if (!isLimit(e)) h.thr(n, l, describe(e)); },
      isLimit: isLimit
    })
  });
})`;

export interface SandboxOptions {
  timeoutMs: number;
}

/** Returns a `RunOptions.execute` implementation backed by a fresh `node:vm` context. */
export function createVmExecutor(options: SandboxOptions): (code: string, tracer: Tracer) => void {
  return (code, tracer) => {
    const context = createContext(Object.create(null), {
      codeGeneration: { strings: false, wasm: false },
    });
    const fail = (fn: () => void): string => {
      try {
        fn();
        return '';
      } catch (err) {
        return tracer.limitError?.message ?? (err as Error).message;
      }
    };
    const host = Object.freeze({
      enter: (n: string, l: number): string => fail(() => tracer.enter(String(n), Number(l))),
      tick: (n: string, l: number): string => fail(() => tracer.tick(String(n), Number(l))),
      exit: (n: string, l: number): void => tracer.exit(String(n), Number(l)),
      thr: (n: string, l: number, d: string): void => tracer.thr(String(n), Number(l), String(d)),
    });
    const install = runInContext(BRIDGE, context, { timeout: options.timeoutMs }) as (h: typeof host) => void;
    install(host);
    try {
      runInContext(`"use strict";${code}`, context, { timeout: options.timeoutMs, displayErrors: false });
    } catch (err) {
      if ((err as { code?: string }).code === 'ERR_SCRIPT_EXECUTION_TIMEOUT') {
        throw tracer.halt('timeoutMs', '<main>', 1);
      }
      throw err;
    }
  };
}
