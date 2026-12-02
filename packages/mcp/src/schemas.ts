import { z } from 'zod';

export const MAX_SOURCE_BYTES = 131_072;
export const MAX_PROFILE_BYTES = 5_242_880;
export const MAX_STEPS = 5_000;
export const MAX_TIMEOUT_MS = 2_500;

export const CALL_TREE_NODE_MAX = 5_000;

export const CallTreeNodeSchema = z.object({
  id: z.string().min(1).max(128),
  parentId: z.string().max(128).nullable(),
  name: z.string().max(512),
  line: z.number().int().min(1),
  depth: z.number().int().min(1),
  selfSteps: z.number().int().min(0),
  totalSteps: z.number().int().min(0),
  loopTicks: z.number().int().min(0),
  isHotspot: z.boolean(),
  exception: z.string().max(2048).nullable(),
  limitExceeded: z.boolean(),
  get children() {
    return z.array(CallTreeNodeSchema).max(CALL_TREE_NODE_MAX);
  },
});

export const TraceAnalysisSchema = z.object({
  language: z.enum(['typescript', 'javascript', 'python']),
  totalEvents: z.number().int().min(0),
  maxDepth: z.number().int().min(0),
  hotspotCount: z.number().int().min(0),
  haltedByLimit: z.boolean(),
  hasException: z.boolean(),
  elidedFrames: z.number().int().min(0).optional(),
  rootNodes: z.array(CallTreeNodeSchema).max(CALL_TREE_NODE_MAX),
  hotspotFrames: z.array(CallTreeNodeSchema).max(CALL_TREE_NODE_MAX),
  diagnosticSummary: z.string().max(4096),
});

const TRACE_LANGUAGES = ['typescript', 'javascript', 'python', 'cpuprofile', 'chrometrace', 'stacklog'] as const;
const CODE_LANGUAGES: ReadonlySet<string> = new Set(['typescript', 'javascript', 'python']);

function byteLength(text: string): number {
  return Buffer.byteLength(text, 'utf8');
}

/** Raw trace source input (code or profile) with execution bounds. */
export const TraceSourceSchema = z
  .object({
    language: z.enum(TRACE_LANGUAGES),
    source: z.string().min(1).max(MAX_PROFILE_BYTES),
    maxSteps: z.number().int().min(1).max(MAX_STEPS).default(MAX_STEPS),
    timeoutMs: z.number().int().min(50).max(MAX_TIMEOUT_MS).default(MAX_TIMEOUT_MS),
  })
  .superRefine((value, ctx) => {
    const bytes = byteLength(value.source);
    if (CODE_LANGUAGES.has(value.language) && bytes > MAX_SOURCE_BYTES) {
      ctx.addIssue({ code: 'custom', path: ['source'], message: `Code source is ${bytes} bytes; maxSourceBytes is ${MAX_SOURCE_BYTES}` });
    }
    if (bytes > MAX_PROFILE_BYTES) {
      ctx.addIssue({ code: 'custom', path: ['source'], message: `Profile is ${bytes} bytes; maxProfileBytes is ${MAX_PROFILE_BYTES}` });
    }
  });

export const InspectTraceInput = TraceSourceSchema;

const AnalysisInput = z.object({ analysis: TraceAnalysisSchema });

/** Either an existing analysis or raw source to analyze. */
export const TraceInputOrAnalysisSchema = z.union([AnalysisInput, TraceSourceSchema]);

export const SonifyHotspotsInput = TraceInputOrAnalysisSchema;

export const CheckAriaInvariantsInput = z.object({
  tree: z.array(CallTreeNodeSchema).max(CALL_TREE_NODE_MAX),
  livePoliteness: z.string().max(32).default('polite'),
  debounceMs: z.number().min(0).max(60_000).default(180),
  cancelsSpeech: z.boolean().default(true),
});

export const CompareTracesInput = z.object({
  before: TraceInputOrAnalysisSchema,
  after: TraceInputOrAnalysisSchema,
});

export const ExportBugfixSpecInput = z.union([
  z.object({ analysis: TraceAnalysisSchema, featureSlug: z.string().max(128).optional() }),
  TraceSourceSchema.safeExtend({ featureSlug: z.string().max(128).optional() }),
]);
