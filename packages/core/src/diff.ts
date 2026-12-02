import type { TraceAnalysisResult, TraceDiffResult } from './types.js';

/** Deterministic Before (Run A) vs After (Run B) comparison. */
export function diffTraces(before: TraceAnalysisResult, after: TraceAnalysisResult): TraceDiffResult {
  const stepDelta = after.totalEvents - before.totalEvents;
  const stepDeltaPct = before.totalEvents === 0 ? 0 : Math.round((stepDelta / before.totalEvents) * 1000) / 10;
  const hotspotDelta = after.hotspotCount - before.hotspotCount;
  const maxDepthDelta = after.maxDepth - before.maxDepth;
  const haltDelta = (after.haltedByLimit ? 1 : 0) - (before.haltedByLimit ? 1 : 0);
  const haltedResolved = before.haltedByLimit && !after.haltedByLimit;

  const sign = (n: number): string => (n > 0 ? `+${n}` : String(n));
  const parts = [
    `Steps ${before.totalEvents} -> ${after.totalEvents} (${sign(stepDelta)}, ${sign(stepDeltaPct)}%)`,
    `hotspots ${before.hotspotCount} -> ${after.hotspotCount}`,
    `max depth ${before.maxDepth} -> ${after.maxDepth}`,
  ];
  if (haltedResolved) parts.push('halt resolved');
  else if (haltDelta > 0) parts.push('new halt introduced');
  return {
    stepDelta,
    stepDeltaPct,
    hotspotDelta,
    maxDepthDelta,
    depthDelta: maxDepthDelta,
    haltDelta,
    haltedResolved,
    summary: `${parts.join('; ')}.`,
  };
}
