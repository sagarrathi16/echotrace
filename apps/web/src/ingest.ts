import type { TraceAnalysisResult } from '@echotrace/core';
import { MAX_PROFILE_BYTES, ProfileParseError, parseCpuProfile, parseStackTraceLog, utf8ByteLength } from '@echotrace/core';

/** What a dropped or pasted text turned out to be. */
export type IngestKind = 'cpuprofile' | 'chrometrace' | 'stacklog';

export type IngestResult =
  | { ok: true; kind: IngestKind; analysis: TraceAnalysisResult; bytes: number }
  | { ok: false; message: string };

const fail = (message: string): IngestResult => ({ ok: false, message });

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** True for languages that are read-only profile data parsed on the main thread (no Worker). */
export function isProfileKind(language: string): language is IngestKind {
  return language === 'cpuprofile' || language === 'chrometrace' || language === 'stacklog';
}

/** Size gate for a file that has not been read yet, so a 2 GiB drop is never loaded into memory. */
export function checkFileSize(bytes: number, name = 'File'): string | null {
  if (bytes > MAX_PROFILE_BYTES) {
    return `${name} is ${bytes.toLocaleString('en-US')} bytes. The limit is ${MAX_PROFILE_BYTES.toLocaleString('en-US')} bytes (5 MiB).`;
  }
  return null;
}

/**
 * Classify and parse dropped or pasted text (REQ-06.1). Everything runs on the calling thread through
 * @echotrace/core: strict JSON.parse for profiles, a line-oriented reader for logs, no eval, no network.
 * Never throws; failures come back as `{ ok: false, message }` for the error banner.
 */
export function ingestProfileText(text: string): IngestResult {
  if (typeof text !== 'string' || text.trim() === '') return fail('Nothing to import: the input is empty.');
  const bytes = utf8ByteLength(text);
  const tooBig = checkFileSize(bytes, 'Input');
  if (tooBig) return fail(tooBig);

  const first = text.trimStart().charAt(0);
  try {
    if (first === '{' || first === '[') {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        // A log can start with "[" (for example "[vitest] ..."). Fall back to the log reader before giving up.
        try {
          return { ok: true, kind: 'stacklog', analysis: parseStackTraceLog(text), bytes };
        } catch {
          return fail(`Not valid JSON and no stack frames were found: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      const kind: IngestKind = Array.isArray(parsed) || (isRecord(parsed) && Array.isArray(parsed['traceEvents'])) ? 'chrometrace' : 'cpuprofile';
      // parseCpuProfile routes Chrome Trace JSON itself and enforces node and byte caps.
      return { ok: true, kind, analysis: parseCpuProfile(text), bytes };
    }
    return { ok: true, kind: 'stacklog', analysis: parseStackTraceLog(text), bytes };
  } catch (err) {
    if (err instanceof ProfileParseError) return fail(err.message);
    return fail(`Could not read this input: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/** Human note shown above the read-only editor for each imported kind. */
export function importNote(kind: IngestKind): string {
  switch (kind) {
    case 'stacklog':
      return 'Imported stack-trace log. Line numbers belong to the original files, so the source line highlight is off. Use the call tree and the sonar.';
    case 'chrometrace':
      return 'Imported Chrome Trace JSON. Line numbers belong to the traced script, so the source line highlight is off. Use the call tree and the sonar.';
    case 'cpuprofile':
      return 'Recorded V8 profile. Its line numbers belong to the profiled script, so the source line highlight is off. Use the call tree and the sonar.';
  }
}
