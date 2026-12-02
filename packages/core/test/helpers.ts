import { runInstrumentedJs } from '@echotrace/core';
import type { RunOptions, RunResult, Tracer } from '@echotrace/core';

/** Test-only host executor (the real hosts are the browser Worker and the MCP vm sandbox). */
export function testExecute(code: string, tracer: Tracer): void {
  const fn = new Function('__et', `"use strict";${code}`);
  fn(tracer);
}

export function run(
  source: string,
  language: 'typescript' | 'javascript' = 'javascript',
  extra: Partial<RunOptions> = {},
): Promise<RunResult> {
  return runInstrumentedJs(source, { language, execute: testExecute, ...extra });
}
