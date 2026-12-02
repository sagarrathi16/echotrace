import { flattenTree, summarize } from './analyzer.js';
import { utf8ByteLength } from './instrumentor.js';
import type { CallTreeNode, TraceAnalysisResult } from './types.js';
import { MAX_PROFILE_BYTES, MAX_TREE_DEPTH, MAX_TREE_NODES } from './types.js';

export class ProfileParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProfileParseError';
  }
}

interface CpuProfileNode {
  id: number;
  callFrame?: { functionName?: string; url?: string; lineNumber?: number };
  hitCount?: number;
  children?: number[];
}

interface CpuProfileShape {
  nodes: CpuProfileNode[];
  samples?: number[];
}

/** Share of non-idle samples at which a node becomes a hotspot. */
const HOTSPOT_SAMPLE_SHARE = 0.15;
const NON_WORK_FRAMES = new Set(['(idle)', '(program)', '(root)', '(garbage collector)']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Parse a V8 `.cpuprofile` ({ nodes, samples, timeDeltas }) using strict
 * JSON.parse only. Output is capped at MAX_TREE_NODES nodes.
 */
export function parseCpuProfile(rawJson: string, maxBytes: number = MAX_PROFILE_BYTES): TraceAnalysisResult {
  if (typeof rawJson !== 'string') throw new ProfileParseError('Profile must be a JSON string');
  const bytes = utf8ByteLength(rawJson);
  if (bytes > maxBytes) throw new ProfileParseError(`Profile is ${bytes} bytes; maxProfileBytes is ${maxBytes}`);

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch (err) {
    throw new ProfileParseError(`Invalid JSON: ${(err as Error).message}`);
  }
  if (Array.isArray(parsed) || (isRecord(parsed) && Array.isArray(parsed['traceEvents']))) {
    throw new ProfileParseError('Chrome Trace JSON import is not available yet (planned for Wave 1 / T1.1); supply a V8 .cpuprofile');
  }
  if (!isRecord(parsed) || !Array.isArray(parsed['nodes'])) {
    throw new ProfileParseError('Not a V8 .cpuprofile: missing "nodes" array');
  }
  const profile = parsed as unknown as CpuProfileShape;
  if (profile.nodes.length === 0) throw new ProfileParseError('.cpuprofile contains no nodes');

  const byId = new Map<number, CpuProfileNode>();
  for (const n of profile.nodes) {
    if (!isRecord(n) || typeof n.id !== 'number') throw new ProfileParseError('Profile node missing numeric "id"');
    byId.set(n.id, n);
  }

  // Sample weights: `samples` array wins, `hitCount` is the fallback.
  const hits = new Map<number, number>();
  if (Array.isArray(profile.samples)) {
    for (const s of profile.samples) {
      if (typeof s === 'number') hits.set(s, (hits.get(s) ?? 0) + 1);
    }
  } else {
    for (const n of profile.nodes) hits.set(n.id, typeof n.hitCount === 'number' ? n.hitCount : 0);
  }

  // Find root: the node that is nobody's child.
  const childIds = new Set<number>();
  for (const n of profile.nodes) for (const c of n.children ?? []) childIds.add(c);
  const rootProfileNode = profile.nodes.find((n) => !childIds.has(n.id)) ?? (profile.nodes[0] as CpuProfileNode);

  let truncated = false;
  let elided = 0;
  let created = 0;
  const makeTreeNode = (pn: CpuProfileNode, parent: CallTreeNode | null, depth: number): CallTreeNode => {
    created++;
    const fnName = pn.callFrame?.functionName || '(anonymous)';
    const self = hits.get(pn.id) ?? 0;
    return {
      id: `p${pn.id}`,
      parentId: parent ? parent.id : null,
      name: fnName,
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

  // Iterative DFS build (profiles can be deep); stop at MAX_TREE_NODES.
  const root = makeTreeNode(rootProfileNode, null, 1);
  const seen = new Set<number>([rootProfileNode.id]);
  const work: Array<{ pn: CpuProfileNode; node: CallTreeNode }> = [{ pn: rootProfileNode, node: root }];
  while (work.length > 0) {
    const { pn, node } = work.pop() as { pn: CpuProfileNode; node: CallTreeNode };
    if (node.depth >= MAX_TREE_DEPTH) {
      elided += pn.children?.length ?? 0;
      continue;
    }
    for (const cid of pn.children ?? []) {
      const cpn = byId.get(cid);
      if (!cpn || seen.has(cid)) continue;
      if (created >= MAX_TREE_NODES) {
        truncated = true;
        break;
      }
      seen.add(cid);
      const child = makeTreeNode(cpn, node, node.depth + 1);
      node.children.push(child);
      work.push({ pn: cpn, node: child });
    }
  }

  // Roll up totals.
  const all = flattenTree([root]);
  for (let i = all.length - 1; i >= 0; i--) {
    const n = all[i] as CallTreeNode;
    let total = n.selfSteps;
    for (const c of n.children) total += c.totalSteps;
    n.totalSteps = total;
  }

  let workSamples = 0;
  for (const n of all) if (!NON_WORK_FRAMES.has(n.name)) workSamples += n.selfSteps;
  for (const n of all) {
    if (NON_WORK_FRAMES.has(n.name) || workSamples === 0) continue;
    if (n.selfSteps / workSamples >= HOTSPOT_SAMPLE_SHARE) n.isHotspot = true;
  }

  const hotspotFrames = all.filter((n) => n.isHotspot);
  const result: TraceAnalysisResult = {
    language: 'javascript',
    totalEvents: all.reduce((sum, n) => sum + n.selfSteps, 0),
    maxDepth: all.reduce((m, n) => Math.max(m, n.depth), 0),
    hotspotCount: hotspotFrames.length,
    haltedByLimit: false,
    hasException: false,
    rootNodes: [root],
    hotspotFrames,
    diagnosticSummary: '',
  };
  if (elided > 0) result.elidedFrames = elided;
  result.diagnosticSummary =
    summarize(result, all).replace(/^Traced (\d+) steps/, 'Profiled $1 samples') +
    (truncated ? ` Tree truncated at ${MAX_TREE_NODES} nodes.` : '') +
    (elided > 0 ? ` ${elided} frames deeper than ${MAX_TREE_DEPTH} levels were folded.` : '');
  return result;
}
