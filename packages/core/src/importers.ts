import { flattenTree, summarize } from './analyzer.js';
import { utf8ByteLength } from './instrumentor.js';
import type { CallTreeNode, TraceAnalysisResult, TraceLanguage } from './types.js';
import { DEFAULT_TRACE_LIMITS, MAX_PROFILE_BYTES, MAX_TREE_DEPTH, MAX_TREE_NODES } from './types.js';

export class ProfileParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileParseError';
  }
}

/** Stack-trace logs are read line by line; anything beyond this many lines is ignored. */
export const MAX_STACK_LOG_LINES = 1_000;
/** Each log line is truncated to this many characters before pattern matching. */
const MAX_STACK_LOG_LINE_CHARS = 500;

/** Share of non-idle samples at which a node becomes a hotspot. */
const HOTSPOT_SAMPLE_SHARE = 0.15;
const NON_WORK_FRAMES = new Set(['(idle)', '(program)', '(root)', '(garbage collector)', '(trace)']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// ---------------------------------------------------------------------------------------------
// Shared helpers (strict JSON.parse only, capped trees, deterministic results)
// ---------------------------------------------------------------------------------------------

function parseJsonStrict(rawJson: string, maxBytes: number): unknown {
  if (typeof rawJson !== 'string') throw new ProfileParseError('Profile must be a JSON string');
  const bytes = utf8ByteLength(rawJson);
  if (bytes > maxBytes) throw new ProfileParseError(`Profile is ${bytes} bytes; maxProfileBytes is ${maxBytes}`);
  try {
    return JSON.parse(rawJson);
  } catch (err) {
    throw new ProfileParseError(`Invalid JSON: ${(err as Error).message}`);
  }
}

interface CapResult {
  root: CallTreeNode;
  truncated: boolean;
  elided: number;
}

/**
 * Iterative, depth-capped and node-capped tree construction shared by every importer.
 * `children` must never return a node twice (callers de-duplicate), so cycles cannot occur.
 */
function capTree<S>(
  rootSource: S,
  children: (source: S) => readonly S[],
  make: (source: S, parent: CallTreeNode | null, depth: number) => CallTreeNode,
  maxNodes: number,
): CapResult {
  const root = make(rootSource, null, 1);
  let created = 1;
  let truncated = false;
  let elided = 0;
  const work: Array<{ source: S; node: CallTreeNode }> = [{ source: rootSource, node: root }];
  while (work.length > 0) {
    const { source, node } = work.pop() as { source: S; node: CallTreeNode };
    const kids = children(source);
    if (node.depth >= MAX_TREE_DEPTH) {
      elided += kids.length;
      continue;
    }
    for (const kid of kids) {
      if (created >= maxNodes) {
        truncated = true;
        break;
      }
      created++;
      const child = make(kid, node, node.depth + 1);
      node.children.push(child);
      work.push({ source: kid, node: child });
    }
  }
  return { root, truncated, elided };
}

function rollUpTotals(roots: readonly CallTreeNode[]): CallTreeNode[] {
  const all = flattenTree(roots);
  for (let i = all.length - 1; i >= 0; i--) {
    const n = all[i] as CallTreeNode;
    let total = n.selfSteps;
    for (const c of n.children) total += c.totalSteps;
    n.totalSteps = total;
  }
  return all;
}

function markShareHotspots(all: readonly CallTreeNode[]): void {
  let work = 0;
  for (const n of all) if (!NON_WORK_FRAMES.has(n.name)) work += n.selfSteps;
  for (const n of all) {
    if (NON_WORK_FRAMES.has(n.name) || work === 0) continue;
    if (n.selfSteps / work >= HOTSPOT_SAMPLE_SHARE) n.isHotspot = true;
  }
}

interface FinalizeOptions {
  language: TraceLanguage;
  noun: 'samples' | 'frames';
  truncated: boolean;
  elided: number;
  maxNodes: number;
}

function finalizeResult(roots: CallTreeNode[], all: readonly CallTreeNode[], opts: FinalizeOptions): TraceAnalysisResult {
  const hotspotFrames = all.filter((n) => n.isHotspot);
  const result: TraceAnalysisResult = {
    language: opts.language,
    totalEvents: all.reduce((sum, n) => sum + n.selfSteps, 0),
    maxDepth: all.reduce((m, n) => Math.max(m, n.depth), 0),
    hotspotCount: hotspotFrames.length,
    haltedByLimit: false,
    hasException: all.some((n) => n.exception !== null),
    rootNodes: roots,
    hotspotFrames,
    diagnosticSummary: '',
  };
  if (opts.elided > 0) result.elidedFrames = opts.elided;
  const verb = opts.noun === 'samples' ? 'Profiled' : 'Parsed';
  // Imported frames count samples (profiles) or repeats of one frame (logs), not loop iterations.
  const ticks = opts.noun === 'samples' ? ' ($1 samples) at line' : ' (repeated $1 times) at line';
  result.diagnosticSummary =
    summarize(result, all)
      .replace(/^Traced (\d+) steps/, `${verb} $1 ${opts.noun}`)
      .replace(/ after (\d+) steps\./, ` after $1 ${opts.noun}.`)
      .replace(/ \((\d+) loop ticks\) at line/, ticks) +
    (opts.truncated ? ` Tree truncated at ${opts.maxNodes} nodes.` : '') +
    (opts.elided > 0 ? ` ${opts.elided} frames deeper than ${MAX_TREE_DEPTH} levels were folded.` : '');
  return result;
}

// ---------------------------------------------------------------------------------------------
// V8 .cpuprofile
// ---------------------------------------------------------------------------------------------

interface CpuProfileNode {
  id: number;
  parent?: number;
  callFrame?: { functionName?: string; url?: string; lineNumber?: number };
  hitCount?: number;
  children?: number[];
}

function buildFromCpuProfile(nodes: readonly CpuProfileNode[], samples: readonly unknown[] | undefined, maxNodes: number): TraceAnalysisResult {
  if (nodes.length === 0) throw new ProfileParseError('.cpuprofile contains no nodes');

  const byId = new Map<number, CpuProfileNode>();
  for (const n of nodes) {
    if (!isRecord(n) || typeof n.id !== 'number') throw new ProfileParseError('Profile node missing numeric "id"');
    byId.set(n.id, n);
  }

  // Sample weights: a non-empty `samples` array wins, `hitCount` is the fallback.
  const hits = new Map<number, number>();
  if (Array.isArray(samples) && samples.length > 0) {
    for (const s of samples) {
      if (typeof s === 'number') hits.set(s, (hits.get(s) ?? 0) + 1);
    }
  } else {
    for (const n of nodes) hits.set(n.id, typeof n.hitCount === 'number' && n.hitCount > 0 ? n.hitCount : 0);
  }

  // Root: the node that is nobody's child.
  const childIds = new Set<number>();
  for (const n of nodes) for (const c of n.children ?? []) childIds.add(c);
  const rootProfileNode = nodes.find((n) => !childIds.has(n.id)) ?? (nodes[0] as CpuProfileNode);

  const seen = new Set<number>([rootProfileNode.id]);
  const childrenOf = (pn: CpuProfileNode): CpuProfileNode[] => {
    const out: CpuProfileNode[] = [];
    for (const cid of pn.children ?? []) {
      const cpn = byId.get(cid);
      if (!cpn || seen.has(cid)) continue;
      seen.add(cid);
      out.push(cpn);
    }
    return out;
  };
  const make = (pn: CpuProfileNode, parent: CallTreeNode | null, depth: number): CallTreeNode => {
    const self = hits.get(pn.id) ?? 0;
    return {
      id: `p${pn.id}`,
      parentId: parent ? parent.id : null,
      name: pn.callFrame?.functionName || '(anonymous)',
      line: Math.max(1, (pn.callFrame?.lineNumber ?? 0) + 1),
      depth,
      selfSteps: self,
      totalSteps: self,
      loopTicks: self,
      isHotspot: false,
      exception: null,
      limitExceeded: false,
      children: [],
    };
  };

  const { root, truncated, elided } = capTree(rootProfileNode, childrenOf, make, maxNodes);
  const all = rollUpTotals([root]);
  markShareHotspots(all);
  return finalizeResult([root], all, { language: 'javascript', noun: 'samples', truncated, elided, maxNodes });
}

/**
 * Parse a V8 `.cpuprofile` ({ nodes, samples, timeDeltas }) using strict JSON.parse only.
 * Chrome Trace JSON (an event array or `{ traceEvents }`) is detected and routed to
 * {@link parseChromeTrace}. Output is capped at `maxNodes` (default MAX_TREE_NODES) tree nodes.
 */
export function parseCpuProfile(
  rawJson: string,
  maxBytes: number = MAX_PROFILE_BYTES,
  maxNodes: number = MAX_TREE_NODES,
): TraceAnalysisResult {
  const parsed = parseJsonStrict(rawJson, maxBytes);
  if (Array.isArray(parsed) || (isRecord(parsed) && Array.isArray(parsed['traceEvents']))) {
    return buildFromChromeTrace(parsed, maxNodes);
  }
  if (!isRecord(parsed) || !Array.isArray(parsed['nodes'])) {
    throw new ProfileParseError('Not a V8 .cpuprofile: missing "nodes" array');
  }
  return buildFromCpuProfile(parsed['nodes'] as CpuProfileNode[], parsed['samples'] as unknown[] | undefined, maxNodes);
}

// ---------------------------------------------------------------------------------------------
// Chrome Trace JSON (ProfileChunk samples, or X / B / E duration events)
// ---------------------------------------------------------------------------------------------

interface Span {
  name: string;
  line: number;
  start: number;
  end: number;
}

interface SpanNode {
  name: string;
  line: number;
  durUs: number;
  childUs: number;
  children: SpanNode[];
}

function eventData(ev: Record<string, unknown>): Record<string, unknown> | null {
  const args = ev['args'];
  if (!isRecord(args)) return null;
  const data = args['data'];
  return isRecord(data) ? data : null;
}

/** Collect `cpuProfile` payloads (ProfileChunk / CpuProfile events) into one profile. */
function collectProfileChunks(events: readonly unknown[]): { nodes: CpuProfileNode[]; samples: number[] } | null {
  const merged = new Map<number, CpuProfileNode>();
  const samples: number[] = [];
  let found = false;
  for (const ev of events) {
    if (!isRecord(ev)) continue;
    const data = eventData(ev);
    const cp = data && isRecord(data['cpuProfile']) ? (data['cpuProfile'] as Record<string, unknown>) : null;
    if (!cp) continue;
    found = true;
    if (Array.isArray(cp['nodes'])) {
      for (const n of cp['nodes']) {
        if (!isRecord(n) || typeof n['id'] !== 'number') continue;
        const id = n['id'] as number;
        const node = n as unknown as CpuProfileNode;
        const existing = merged.get(id);
        if (!existing) merged.set(id, { ...node });
        else if (typeof node.parent === 'number' && existing.parent === undefined) existing.parent = node.parent;
      }
    }
    if (Array.isArray(cp['samples'])) for (const s of cp['samples']) if (typeof s === 'number') samples.push(s);
  }
  if (!found || merged.size === 0) return null;
  // Chunks describe edges with `parent`; derive `children` so one tree builder serves every format.
  for (const n of merged.values()) {
    if (typeof n.parent !== 'number') continue;
    const p = merged.get(n.parent);
    if (!p) continue;
    p.children = p.children ?? [];
    if (!p.children.includes(n.id)) p.children.push(n.id);
  }
  return { nodes: [...merged.values()], samples };
}

function collectSpans(events: readonly unknown[]): Map<string, Span[]> {
  const byThread = new Map<string, Span[]>();
  const open = new Map<string, Array<{ name: string; line: number; ts: number }>>();
  const add = (key: string, span: Span): void => {
    const list = byThread.get(key);
    if (list) list.push(span);
    else byThread.set(key, [span]);
  };
  for (const ev of events) {
    if (!isRecord(ev)) continue;
    const ph = ev['ph'];
    const ts = ev['ts'];
    if (typeof ts !== 'number' || !Number.isFinite(ts)) continue;
    const key = `${String(ev['pid'] ?? 0)}:${String(ev['tid'] ?? 0)}`;
    const data = eventData(ev);
    const rawLine = data ? data['lineNumber'] : undefined;
    const line = typeof rawLine === 'number' && Number.isFinite(rawLine) ? Math.max(1, Math.floor(rawLine)) : 1;
    const name = typeof ev['name'] === 'string' && ev['name'] !== '' ? (ev['name'] as string) : '(anonymous)';
    if (ph === 'X') {
      const dur = ev['dur'];
      if (typeof dur === 'number' && Number.isFinite(dur) && dur >= 0) add(key, { name, line, start: ts, end: ts + dur });
    } else if (ph === 'B') {
      const stack = open.get(key);
      if (stack) stack.push({ name, line, ts });
      else open.set(key, [{ name, line, ts }]);
    } else if (ph === 'E') {
      const b = open.get(key)?.pop();
      if (b && ts >= b.ts) add(key, { name: b.name, line: b.line, start: b.ts, end: ts });
    }
  }
  return byThread;
}

function buildSpanForest(spans: Span[]): SpanNode[] {
  const sorted = [...spans].sort((a, b) => a.start - b.start || b.end - a.end);
  const roots: SpanNode[] = [];
  const stack: Array<{ node: SpanNode; end: number }> = [];
  for (const span of sorted) {
    while (stack.length > 0 && span.start >= (stack[stack.length - 1] as { end: number }).end) stack.pop();
    const node: SpanNode = { name: span.name, line: span.line, durUs: span.end - span.start, childUs: 0, children: [] };
    const parent = stack[stack.length - 1];
    if (parent) {
      parent.node.children.push(node);
      parent.node.childUs += node.durUs;
    } else roots.push(node);
    stack.push({ node, end: span.end });
  }
  return roots;
}

function buildFromChromeTrace(parsed: unknown, maxNodes: number): TraceAnalysisResult {
  const events = Array.isArray(parsed) ? parsed : isRecord(parsed) && Array.isArray(parsed['traceEvents']) ? (parsed['traceEvents'] as unknown[]) : [];
  if (events.length === 0) throw new ProfileParseError('Chrome Trace JSON contains no events');

  const chunks = collectProfileChunks(events);
  if (chunks) return buildFromCpuProfile(chunks.nodes, chunks.samples, maxNodes);

  const threads = collectSpans(events);
  const forest: SpanNode[] = [];
  for (const key of [...threads.keys()].sort()) forest.push(...buildSpanForest(threads.get(key) as Span[]));
  if (forest.length === 0) {
    throw new ProfileParseError('Chrome Trace JSON contains no ProfileChunk samples or duration (X/B/E) events');
  }

  const traceRoot: SpanNode = { name: '(trace)', line: 1, durUs: 0, childUs: 0, children: forest };
  let counter = 0;
  const make = (s: SpanNode, parent: CallTreeNode | null, depth: number): CallTreeNode => {
    const self = s === traceRoot ? 0 : Math.max(1, Math.round(Math.max(0, s.durUs - s.childUs) / 1000));
    return {
      id: `c${counter++}`,
      parentId: parent ? parent.id : null,
      name: s.name,
      line: s.line,
      depth,
      selfSteps: self,
      totalSteps: self,
      loopTicks: self,
      isHotspot: false,
      exception: null,
      limitExceeded: false,
      children: [],
    };
  };
  const { root, truncated, elided } = capTree(traceRoot, (s) => s.children, make, maxNodes);
  const all = rollUpTotals([root]);
  markShareHotspots(all);
  return finalizeResult([root], all, { language: 'javascript', noun: 'samples', truncated, elided, maxNodes });
}

/** Parse Chrome Trace JSON (`[...events]` or `{ traceEvents }`) with strict JSON.parse, capped at `maxNodes`. */
export function parseChromeTrace(
  rawJson: string,
  maxBytes: number = MAX_PROFILE_BYTES,
  maxNodes: number = MAX_TREE_NODES,
): TraceAnalysisResult {
  const parsed = parseJsonStrict(rawJson, maxBytes);
  if (!Array.isArray(parsed) && !(isRecord(parsed) && Array.isArray(parsed['traceEvents']))) {
    throw new ProfileParseError('Not Chrome Trace JSON: expected an event array or a "traceEvents" array');
  }
  return buildFromChromeTrace(parsed, maxNodes);
}

// ---------------------------------------------------------------------------------------------
// Node / Python / Vitest / Pytest stack-trace logs
// ---------------------------------------------------------------------------------------------

type FrameKind = 'node' | 'python' | 'vitest' | 'pytest';

interface LogFrame {
  name: string;
  line: number;
  kind: FrameKind;
  /** Extra identical frames Python elided with "[Previous line repeated N more times]". */
  extra?: number;
}

/** Python prints at most a few frames of a runaway recursion, then this marker with the true count. */
const MAX_REPEAT_EXTRA = 1_000_000;

interface LogBlock {
  frames: LogFrame[];
  /** `outer`: frames are printed outermost first (Python, Pytest). `inner`: innermost first (Node, Vitest). */
  order: 'outer' | 'inner' | null;
  exception: string | null;
  /** First pytest `E` line wins; Python prints the final exception last, so later lines overwrite. */
  exceptionLocked: boolean;
  title: string | null;
}

const DIGITS = /^\d+$/;
const ERROR_HEADER = /^(?:Uncaught\s+)?([A-Za-z_$][\w$.]*(?:Error|Exception))(?::\s*(.*))?$/;

/** `file:line:col` -> line (no regex backtracking on long input). */
function lineFromLocation(loc: string): number | null {
  const lastColon = loc.lastIndexOf(':');
  if (lastColon < 0) return null;
  const tail = loc.slice(lastColon + 1);
  if (!DIGITS.test(tail)) return null;
  const rest = loc.slice(0, lastColon);
  const prevColon = rest.lastIndexOf(':');
  if (prevColon >= 0) {
    const maybeLine = rest.slice(prevColon + 1);
    if (DIGITS.test(maybeLine)) return Number(maybeLine); // file:line:col
  }
  return Number(tail); // file:line
}

function parseNodeFrame(t: string): LogFrame | null {
  if (!t.startsWith('at ')) return null;
  let rest = t.slice(3).trim();
  if (rest.startsWith('async ')) rest = rest.slice(6).trim();
  let name = '';
  let loc = rest;
  if (rest.endsWith(')')) {
    const open = rest.lastIndexOf(' (');
    if (open >= 0) {
      name = rest.slice(0, open).trim();
      loc = rest.slice(open + 2, -1);
    }
  }
  const line = lineFromLocation(loc);
  if (line === null) return null;
  return { name: name || '(anonymous)', line: Math.max(1, line), kind: 'node' };
}

function parsePythonFrame(t: string): LogFrame | null {
  if (!t.startsWith('File "')) return null;
  const marker = t.indexOf('", line ', 6);
  if (marker < 0) return null;
  const after = t.slice(marker + 8);
  const m = /^(\d+)(?:, in (.*))?$/.exec(after);
  if (!m) return null;
  return { name: (m[2] ?? '').trim() || '<module>', line: Math.max(1, Number(m[1])), kind: 'python' };
}

function parseVitestFrame(t: string): LogFrame | null {
  if (!t.startsWith('\u276F ')) return null;
  const rest = t.slice(2).trim();
  const space = rest.lastIndexOf(' ');
  const name = space >= 0 ? rest.slice(0, space).trim() : '';
  const loc = space >= 0 ? rest.slice(space + 1) : rest;
  const line = lineFromLocation(loc);
  if (line === null) return null;
  return { name: name || '(anonymous)', line: Math.max(1, line), kind: 'vitest' };
}

function parsePytestFrame(t: string): LogFrame | null {
  const m = /^(\S+\.py):(\d+): in (.+)$/.exec(t);
  if (!m) return null;
  return { name: (m[3] as string).trim(), line: Math.max(1, Number(m[2])), kind: 'pytest' };
}

/** `file.py:12: AssertionError`, the final location line pytest prints when no `in fn` frames exist. */
function parsePytestLocation(t: string): { line: number; rest: string } | null {
  const m = /^(\S+\.py):(\d+): (\S.*)$/.exec(t);
  if (!m || (m[3] as string).startsWith('in ')) return null;
  return { line: Math.max(1, Number(m[2])), rest: (m[3] as string).trim() };
}

function newBlock(title: string | null = null, order: LogBlock['order'] = null): LogBlock {
  return { frames: [], order, exception: null, exceptionLocked: false, title };
}

/**
 * Parse a Node, Python, Vitest or Pytest failure log into a call tree: one root per stack, outermost
 * frame first. Consecutive repeated frames collapse into one node whose `loopTicks` is the repeat
 * count (so runaway recursion becomes a hotspot), and the error message lands on the innermost frame.
 * Reads at most MAX_STACK_LOG_LINES lines and never evaluates input.
 */
export function parseStackTraceLog(
  rawText: string,
  maxBytes: number = MAX_PROFILE_BYTES,
  maxNodes: number = MAX_TREE_NODES,
): TraceAnalysisResult {
  if (typeof rawText !== 'string') throw new ProfileParseError('Stack-trace log must be a string');
  const bytes = utf8ByteLength(rawText);
  if (bytes > maxBytes) throw new ProfileParseError(`Log is ${bytes} bytes; maxProfileBytes is ${maxBytes}`);
  if (rawText.trim() === '') throw new ProfileParseError('Stack-trace log is empty');

  const lines = rawText.split('\n', MAX_STACK_LOG_LINES);
  const blocks: LogBlock[] = [];
  const state: { cur: LogBlock | null } = { cur: null };
  const open = (title: string | null = null, order: LogBlock['order'] = null): LogBlock => {
    const b = newBlock(title, order);
    blocks.push(b);
    state.cur = b;
    return b;
  };

  for (const rawLine of lines) {
    const t = rawLine.slice(0, MAX_STACK_LOG_LINE_CHARS).replace(/\r$/, '').trim();
    if (t === '') continue;

    if (t.startsWith('Traceback (most recent call last)')) {
      open(null, 'outer');
      continue;
    }
    if (t.length > 6 && t.startsWith('___') && t.endsWith('___')) {
      open(t.replace(/^_+\s*/, '').replace(/\s*_+$/, ''), 'outer');
      continue;
    }

    const repeat = /^\[Previous line repeated (\d+) more times?\]$/.exec(t);
    if (repeat) {
      const last = state.cur?.frames[state.cur.frames.length - 1];
      if (last) last.extra = (last.extra ?? 0) + Math.min(MAX_REPEAT_EXTRA, Number(repeat[1]));
      continue;
    }

    const frame = parseNodeFrame(t) ?? parsePythonFrame(t) ?? parseVitestFrame(t) ?? parsePytestFrame(t);
    if (frame) {
      const block: LogBlock = state.cur ?? open();
      block.frames.push(frame);
      if (block.order === null) block.order = frame.kind === 'python' || frame.kind === 'pytest' ? 'outer' : 'inner';
      continue;
    }

    const pyLoc = state.cur ? parsePytestLocation(t) : null;
    if (pyLoc && state.cur) {
      const block: LogBlock = state.cur;
      block.frames.push({ name: block.title ?? '(test)', line: pyLoc.line, kind: 'pytest' });
      if (block.exception === null) block.exception = pyLoc.rest;
      continue;
    }

    const eLine = /^E\s+(.*)$/.exec(t);
    if (eLine && state.cur) {
      const block: LogBlock = state.cur;
      const text = (eLine[1] as string).trim();
      if (text !== '' && !block.exceptionLocked) {
        block.exception = text;
        block.exceptionLocked = true;
      }
      continue;
    }

    const header = ERROR_HEADER.exec(t);
    if (header) {
      const text = header[2] ? `${header[1]}: ${header[2]}` : (header[1] as string);
      const block: LogBlock | null = state.cur;
      if (block && block.frames.length > 0 && block.order === 'outer') {
        if (!block.exceptionLocked) block.exception = text;
      } else if (block && block.frames.length === 0 && block.exception === null) {
        block.exception = text;
      } else {
        open().exception = text;
      }
    }
  }

  const usable = blocks.filter((b) => b.frames.length > 0);
  if (usable.length === 0) throw new ProfileParseError('No stack frames recognized (expected Node, Python, Vitest or Pytest frames)');

  const roots: CallTreeNode[] = [];
  let created = 0;
  let truncated = false;
  let elided = 0;
  let peakDepth = 0;
  let language: TraceLanguage | null = null;

  for (const block of usable) {
    const ordered = block.order === 'inner' ? [...block.frames].reverse() : block.frames;
    language ??= ordered.some((f) => f.kind === 'python' || f.kind === 'pytest') ? 'python' : 'javascript';

    // Collapse consecutive identical frames into one group.
    const groups: Array<{ name: string; line: number; count: number }> = [];
    for (const f of ordered) {
      const weight = 1 + (f.extra ?? 0);
      const last = groups[groups.length - 1];
      if (last && last.name === f.name && last.line === f.line) last.count += weight;
      else groups.push({ name: f.name, line: f.line, count: weight });
    }
    peakDepth = Math.max(peakDepth, groups.length);

    let parent: CallTreeNode | null = null;
    let innermost: CallTreeNode | null = null;
    for (let i = 0; i < groups.length; i++) {
      const g = groups[i] as { name: string; line: number; count: number };
      if (i >= MAX_TREE_DEPTH) {
        const anchor = innermost as CallTreeNode;
        anchor.selfSteps += g.count;
        elided += g.count;
        continue;
      }
      if (created >= maxNodes) {
        truncated = true;
        break;
      }
      created++;
      const node: CallTreeNode = {
        id: `s${created}`,
        parentId: parent ? parent.id : null,
        name: g.name,
        line: g.line,
        depth: i + 1,
        selfSteps: g.count,
        totalSteps: g.count,
        loopTicks: g.count > 1 ? g.count : 0,
        isHotspot: g.count >= DEFAULT_TRACE_LIMITS.hotspotLoopThreshold,
        exception: null,
        limitExceeded: false,
        children: [],
      };
      if (parent) parent.children.push(node);
      else roots.push(node);
      parent = node;
      innermost = node;
    }
    if (innermost && block.exception !== null) (innermost as CallTreeNode).exception = block.exception;
  }

  const all = rollUpTotals(roots);
  const result = finalizeResult(roots, all, { language: language ?? 'javascript', noun: 'frames', truncated, elided, maxNodes });
  result.maxDepth = Math.max(result.maxDepth, peakDepth);
  return result;
}
