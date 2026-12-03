import type { CallTreeNode, RawTraceEvent, TraceAnalysisResult, TraceLanguage, TraceLimits } from './types.js';
import { DEFAULT_TRACE_LIMITS, MAX_TREE_DEPTH, N_PLUS_ONE_SIBLING_THRESHOLD } from './types.js';

function makeNode(id: string, parentId: string | null, ev: RawTraceEvent): CallTreeNode {
  return {
    id,
    parentId,
    name: ev.name,
    line: Math.max(1, ev.line),
    depth: Math.max(1, ev.depth),
    selfSteps: 1,
    totalSteps: 1,
    loopTicks: 0,
    isHotspot: false,
    exception: null,
    limitExceeded: false,
    children: [],
  };
}

export interface BuiltTree {
  roots: CallTreeNode[];
  steps: number;
  halted: boolean;
  /** True peak call depth, including frames folded beyond MAX_TREE_DEPTH. */
  peakDepth: number;
  /** Frames folded into their depth-capped ancestor. */
  elided: number;
  /** Call depth at which the terminal limit event fired (0 when not halted). */
  haltDepth: number;
}

/**
 * Build the deterministic call tree from raw events (explicit stack, no recursion on input depth).
 * Frames deeper than MAX_TREE_DEPTH are folded into their capped ancestor, so a runaway recursion
 * yields a bounded, serializable tree while `peakDepth` keeps the true depth.
 */
export function buildCallTree(events: readonly RawTraceEvent[]): BuiltTree {
  const roots: CallTreeNode[] = [];
  const stack: Array<CallTreeNode | null> = [];
  let steps = 0;
  let halted = false;
  let peakDepth = 0;
  let elided = 0;
  let haltDepth = 0;

  const realTop = (): CallTreeNode | undefined => {
    const idx = Math.min(stack.length, MAX_TREE_DEPTH) - 1;
    return idx >= 0 ? (stack[idx] as CallTreeNode) : undefined;
  };

  for (const ev of events) {
    switch (ev.kind) {
      case 'enter': {
        steps++;
        if (stack.length >= MAX_TREE_DEPTH) {
          const anchor = realTop() as CallTreeNode;
          anchor.selfSteps++;
          elided++;
          stack.push(null);
        } else {
          const top = realTop();
          const node = makeNode(`n${ev.seq}`, top ? top.id : null, ev);
          node.depth = stack.length + 1;
          if (top) top.children.push(node);
          else roots.push(node);
          stack.push(node);
        }
        peakDepth = Math.max(peakDepth, stack.length);
        break;
      }
      case 'loopTick': {
        steps++;
        const top = realTop();
        if (top) {
          top.loopTicks++;
          top.selfSteps++;
        }
        break;
      }
      case 'exit': {
        steps++;
        stack.pop();
        break;
      }
      case 'throw': {
        const top = realTop();
        if (top && top.exception === null) top.exception = ev.detail ?? 'Error';
        break;
      }
      case 'limit': {
        halted = true;
        haltDepth = Math.max(stack.length, ev.depth);
        const top = realTop() ?? roots[roots.length - 1];
        if (top) top.limitExceeded = true;
        break;
      }
    }
  }
  for (const root of roots) rollUp(root);
  return { roots, steps, halted, peakDepth, elided, haltDepth };
}
/** Iterative post-order roll-up of totalSteps. */
function rollUp(root: CallTreeNode): void {
  const order: CallTreeNode[] = [];
  const work: CallTreeNode[] = [root];
  while (work.length > 0) {
    const n = work.pop() as CallTreeNode;
    order.push(n);
    for (const c of n.children) work.push(c);
  }
  for (let i = order.length - 1; i >= 0; i--) {
    const n = order[i] as CallTreeNode;
    let total = n.selfSteps;
    for (const c of n.children) total += c.totalSteps;
    n.totalSteps = total;
  }
}

export function flattenTree(roots: readonly CallTreeNode[]): CallTreeNode[] {
  const out: CallTreeNode[] = [];
  const work: CallTreeNode[] = [...roots].reverse();
  while (work.length > 0) {
    const n = work.pop() as CallTreeNode;
    out.push(n);
    for (let i = n.children.length - 1; i >= 0; i--) work.push(n.children[i] as CallTreeNode);
  }
  return out;
}

/** Flag hot loops and N+1 sibling amplification. */
export function markHotspots(roots: readonly CallTreeNode[], limits: TraceLimits = DEFAULT_TRACE_LIMITS): void {
  for (const node of flattenTree(roots)) {
    if (node.loopTicks >= limits.hotspotLoopThreshold) node.isHotspot = true;
    if (node.children.length >= N_PLUS_ONE_SIBLING_THRESHOLD) {
      const groups = new Map<string, CallTreeNode[]>();
      for (const child of node.children) {
        const g = groups.get(child.name);
        if (g) g.push(child);
        else groups.set(child.name, [child]);
      }
      for (const group of groups.values()) {
        if (group.length < N_PLUS_ONE_SIBLING_THRESHOLD) continue;
        const total = group.reduce((sum, c) => sum + c.totalSteps, 0);
        // Repeated leaf-only calls (enter + exit with no inner work) are healthy; real work repeated N times is N+1.
        if (total / group.length >= 2) {
          node.isHotspot = true;
          for (const c of group) c.isHotspot = true;
        }
      }
    }
  }
}

/** The N+1 pattern under one frame: a callee it calls again and again, each call doing real work. */
export interface RepeatedCalls {
  /** Name of the repeated callee. */
  name: string;
  /** Line of the first repeated call's frame. */
  line: number;
  /** How many times the parent called it. */
  count: number;
  /** Loop ticks summed over those calls. */
  loopTicks: number;
  /** Steps summed over those calls, including their own callees. */
  steps: number;
}

/**
 * The biggest group of same-named hotspot children under `node` (the calls `markHotspots` flagged as N+1),
 * or null when `node` has no such group. Ties go to the group with more steps, then to the earlier one.
 */
export function repeatedCalls(node: CallTreeNode): RepeatedCalls | null {
  if (node.children.length < N_PLUS_ONE_SIBLING_THRESHOLD) return null;
  const groups = new Map<string, CallTreeNode[]>();
  for (const child of node.children) {
    if (!child.isHotspot) continue;
    const g = groups.get(child.name);
    if (g) g.push(child);
    else groups.set(child.name, [child]);
  }
  let best: RepeatedCalls | null = null;
  for (const [name, group] of groups) {
    if (group.length < N_PLUS_ONE_SIBLING_THRESHOLD) continue;
    const steps = group.reduce((sum, c) => sum + c.totalSteps, 0);
    if (best && (group.length < best.count || (group.length === best.count && steps <= best.steps))) continue;
    const loopTicks = group.reduce((sum, c) => sum + c.loopTicks, 0);
    best = { name, line: (group[0] as CallTreeNode).line, count: group.length, loopTicks, steps };
  }
  return best;
}

export interface AnalyzeOptions {
  language: TraceLanguage;
  limits?: TraceLimits;
}

export function analyzeEvents(events: readonly RawTraceEvent[], options: AnalyzeOptions): TraceAnalysisResult {
  const limits = options.limits ?? DEFAULT_TRACE_LIMITS;
  const { roots, steps, halted, peakDepth, elided, haltDepth } = buildCallTree(events);
  markHotspots(roots, limits);
  const all = flattenTree(roots);
  const hotspotFrames = all.filter((n) => n.isHotspot);
  const maxDepth = Math.max(peakDepth, all.reduce((m, n) => Math.max(m, n.depth), 0));
  const hasException = all.some((n) => n.exception !== null);
  const result: TraceAnalysisResult = {
    language: options.language,
    totalEvents: steps,
    maxDepth,
    hotspotCount: hotspotFrames.length,
    haltedByLimit: halted,
    hasException,
    rootNodes: roots,
    hotspotFrames,
    diagnosticSummary: '',
  };
  if (elided > 0) result.elidedFrames = elided;
  result.diagnosticSummary = summarize(result, all, haltDepth);
  return result;
}

export function summarize(
  result: TraceAnalysisResult,
  all: readonly CallTreeNode[] = flattenTree(result.rootNodes),
  haltDepth = 0,
): string {
  const limited = all.find((n) => n.limitExceeded);
  if (result.haltedByLimit) {
    const where = limited ?? all[all.length - 1];
    const loc = where ? ` in ${where.name}() at depth ${haltDepth || where.depth}, line ${where.line}` : '';
    return `Halted at step ${result.totalEvents}: TraceLimitExceeded${loc}.`;
  }
  const thrown = all.find((n) => n.exception !== null);
  if (thrown) {
    return `Exception "${thrown.exception}" in ${thrown.name}() at line ${thrown.line} after ${result.totalEvents} steps.`;
  }
  const base = `Traced ${result.totalEvents} steps across depth ${result.maxDepth}.`;
  const top = [...result.hotspotFrames].sort((a, b) => b.loopTicks - a.loopTicks || b.totalSteps - a.totalSteps)[0];
  if (top) {
    // An N+1 hotspot is explained by the calls it repeats, not by its own loop count.
    const repeated = repeatedCalls(top);
    if (repeated) {
      const work =
        repeated.loopTicks > 0
          ? `every call runs its own loop (${repeated.loopTicks} loop ticks in all)`
          : `every call repeats the same work (${repeated.steps} steps in all)`;
      return `${base} Hotspot: ${top.name} at line ${top.line} calls ${repeated.name} ${repeated.count} times, and ${work}.`;
    }
    return `${base} Hotspot: ${top.name} (${top.loopTicks} loop ticks) at line ${top.line}.`;
  }
  return `${base} No hotspots.`;
}
