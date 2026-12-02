import type { TraceAnalysisResult } from '@echotrace/core';
import {
  DEFAULT_TRACE_LIMITS,
  InstrumentSyntaxError,
  ProfileParseError,
  SourceTooLargeError,
  checkAriaInvariants,
  diffTraces,
  generateBugfixSpec,
  parseChromeTrace,
  parseCpuProfile,
  parseStackTraceLog,
  runInstrumentedJs,
  sonifyAnalysis,
} from '@echotrace/core';
import { z } from 'zod';
import { createVmExecutor } from './sandbox.js';
import {
  CheckAriaInvariantsInput,
  CompareTracesInput,
  ExportBugfixSpecInput,
  InspectTraceInput,
  SonifyHotspotsInput,
} from './schemas.js';

export interface ToolResult {
  content: Array<{ type: 'text'; text: string }>;
  isError: boolean;
}

/** Expected, user-facing failure (reported as `isError: true`, never crashes the server). */
class ToolError extends Error { }

interface SourceInput {
  language: 'typescript' | 'javascript' | 'python' | 'cpuprofile' | 'chrometrace' | 'stacklog';
  source: string;
  maxSteps: number;
  timeoutMs: number;
}

interface InspectPayload {
  analysis: TraceAnalysisResult;
  error?: string | null;
  timings?: { instrumentMs: number; executeMs: number; totalMs: number };
}

async function inspectSource(input: SourceInput): Promise<InspectPayload> {
  switch (input.language) {
    case 'typescript':
    case 'javascript': {
      const run = await runInstrumentedJs(input.source, {
        language: input.language,
        limits: { ...DEFAULT_TRACE_LIMITS, maxSteps: input.maxSteps, timeoutMs: input.timeoutMs },
        now: () => performance.now(),
        execute: createVmExecutor({ timeoutMs: input.timeoutMs }),
      });
      return {
        analysis: run.analysis,
        error: run.error,
        timings: { instrumentMs: run.instrumentMs, executeMs: run.executeMs, totalMs: run.totalMs },
      };
    }
    case 'cpuprofile':
      return { analysis: parseCpuProfile(input.source) };
    case 'chrometrace':
      return { analysis: parseChromeTrace(input.source) };
    case 'stacklog':
      // Node, Python, Vitest and Pytest failure logs: anchored patterns, never evaluated.
      return { analysis: parseStackTraceLog(input.source) };
    case 'python':
      throw new ToolError(
        'Live Python tracing is not available over MCP: sys.settrace runs in the browser Pyodide Worker. Paste a Python traceback as language "stacklog", or use "javascript", "typescript", "cpuprofile" or "chrometrace".',
      );
  }
}

async function resolveAnalysis(input: { analysis: TraceAnalysisResult } | SourceInput): Promise<TraceAnalysisResult> {
  if ('analysis' in input) return input.analysis;
  return (await inspectSource(input)).analysis;
}

export interface ToolDefinition {
  name: string;
  description: string;
  schema: z.ZodType;
  run: (args: never) => Promise<unknown>;
}

const defineTool = <S extends z.ZodType>(def: {
  name: string;
  description: string;
  schema: S;
  run: (args: z.output<S>) => Promise<unknown>;
}): ToolDefinition => def as unknown as ToolDefinition;

export const TOOLS: ToolDefinition[] = [
  defineTool({
    name: 'inspect_trace',
    description:
      'Trace TypeScript/JavaScript (real AST instrumentation in a vm sandbox, maxSteps <= 5000, timeoutMs <= 2500), or parse a V8 .cpuprofile, Chrome Trace JSON, or a Node/Python/Vitest/Pytest stack-trace log (language "stacklog", <= 5 MiB), and return the call tree, hotspots and a diagnostic summary. Live Python tracing is browser-only and returns an explicit error.',
    schema: InspectTraceInput,
    run: async (args) => inspectSource(args as SourceInput),
  }),
  defineTool({
    name: 'sonify_hotspots',
    description:
      'Compute the deterministic anomaly-first, mono-safe sonification schedule (pentatonic depth pitch, sawtooth N+1 pulse bursts, descending halt chime) with a source line and nodeId on every cue.',
    schema: SonifyHotspotsInput,
    run: async (args) => {
      const analysis = await resolveAnalysis(args as never);
      return { schedule: sonifyAnalysis(analysis), diagnosticSummary: analysis.diagnosticSummary };
    },
  }),
  defineTool({
    name: 'check_aria_invariants',
    description:
      'Validate a call tree as a WAI-ARIA role="treegrid" (aria-level, aria-posinset/setsize, aria-expanded) and check live-region hygiene (polite only, debounce >= 180 ms, speechSynthesis.cancel()).',
    schema: CheckAriaInvariantsInput,
    run: async (args) => {
      const a = args as z.output<typeof CheckAriaInvariantsInput>;
      return checkAriaInvariants(a.tree as never, {
        livePoliteness: a.livePoliteness,
        debounceMs: a.debounceMs,
        cancelsSpeech: a.cancelsSpeech,
      });
    },
  }),
  defineTool({
    name: 'compare_traces',
    description: 'Diff Run A (before) against Run B (after): step, hotspot, depth and halt deltas plus a plain-English summary.',
    schema: CompareTracesInput,
    run: async (args) => {
      const a = args as z.output<typeof CompareTracesInput>;
      const before = await resolveAnalysis(a.before as never);
      const after = await resolveAnalysis(a.after as never);
      return {
        diff: diffTraces(before, after),
        before: before.diagnosticSummary,
        after: after.diagnosticSummary,
      };
    },
  }),
  defineTool({
    name: 'export_bugfix_spec',
    description:
      'Generate a Kiro 3-block bugfix.md (Current Behavior (Defect), Expected Behavior (Correct), Unchanged Behavior (Regression Prevention) with SHALL CONTINUE TO) anchored to the observed hotspot, exception or limit halt.',
    schema: ExportBugfixSpecInput,
    run: async (args) => {
      const a = args as { featureSlug?: string } & ({ analysis: TraceAnalysisResult } | SourceInput);
      const analysis = await resolveAnalysis(a);
      return { markdown: generateBugfixSpec(analysis, a.featureSlug) };
    },
  }),
];

export async function callTool(name: string, rawArgs: unknown): Promise<ToolResult | null> {
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) return null;
  const parsed = tool.schema.safeParse(rawArgs ?? {});
  if (!parsed.success) {
    return errorResult(`Invalid arguments for ${name}:\n${z.prettifyError(parsed.error)}`);
  }
  try {
    const payload = await tool.run(parsed.data as never);
    return { content: [{ type: 'text', text: JSON.stringify(payload) }], isError: false };
  } catch (err) {
    if (err instanceof InstrumentSyntaxError) {
      return errorResult(`Syntax error at line ${err.line}, column ${err.column}: ${err.message}`);
    }
    if (err instanceof ToolError || err instanceof ProfileParseError || err instanceof SourceTooLargeError) {
      return errorResult(err.message);
    }
    process.stderr.write(`[trace-sonifier] unexpected error in ${name}: ${(err as Error).stack ?? String(err)}\n`);
    return errorResult(`Internal error in ${name}: ${(err as Error).message}`);
  }
}

function errorResult(message: string): ToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}
