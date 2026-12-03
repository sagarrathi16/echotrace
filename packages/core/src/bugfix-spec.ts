import { flattenTree, repeatedCalls } from './analyzer.js';
import type { CallTreeNode, TraceAnalysisResult } from './types.js';

function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug.length > 0 ? slug : 'trace-defect';
}

/**
 * Emit a Kiro Bugfix Spec (3 blocks: Current / Expected / Unchanged) anchored
 * to the observed frame names, lines, depths and loop-tick metrics.
 */
export function generateBugfixSpec(analysis: TraceAnalysisResult, featureSlug?: string): string {
  const all = flattenTree(analysis.rootNodes);
  const hotspots: CallTreeNode[] = [...analysis.hotspotFrames].sort(
    (a, b) => b.loopTicks - a.loopTicks || b.totalSteps - a.totalSteps,
  );
  const top = hotspots[0];
  const thrown = all.find((n) => n.exception !== null);
  const limited = all.find((n) => n.limitExceeded);
  const culprit = top ?? thrown ?? limited;
  const slug = featureSlug ? slugify(featureSlug) : slugify(culprit ? `${culprit.name}-trace-defect` : 'trace-defect');

  const current: string[] = [];
  const expected: string[] = [];
  const unchanged: string[] = [];

  if (top) {
    const repeated = repeatedCalls(top);
    const related = new Map<string, number>();
    for (const h of hotspots) {
      // The repeated callee is described on its own below, so it is not listed again here.
      if (h.id !== top.id && h.name !== repeated?.name) related.set(h.name, (related.get(h.name) ?? 0) + 1);
    }
    const relatedText =
      related.size > 0
        ? ` Related hotspot frames: ${[...related].map(([name, count]) => `\`${name}\` x${count}`).join(', ')}.`
        : '';
    const repeatedText = repeated
      ? ` It calls \`${repeated.name}\` (line ${repeated.line}) ${repeated.count} times, and those calls take ${repeated.loopTicks} loop ticks and ${repeated.steps} steps: the same work is repeated once per item (N+1).`
      : '';
    current.push(
      `1.1 WHEN \`${top.name}\` runs (line ${top.line}, depth ${top.depth}) THEN the system executes ${top.loopTicks} loop ticks and ${top.totalSteps} total steps, flagged as a hotspot (${analysis.hotspotCount} hotspot frame(s), ${analysis.totalEvents} steps overall).${repeatedText}${relatedText}`,
    );
    // For an N+1 the parent's own loop is fine (it visits each item once); the repeated work inside the callee is the defect.
    expected.push(
      repeated
        ? `2.1 WHEN \`${top.name}\` runs with the same input THEN the system SHALL make each \`${repeated.name}\` call cheap (for example one lookup through an index such as a Map built once, or one batched call for all items), so the ${repeated.loopTicks} loop ticks spent inside \`${repeated.name}\` fall to near zero and neither \`${top.name}\` nor \`${repeated.name}\` is flagged as a hotspot.`
        : `2.1 WHEN \`${top.name}\` runs with the same input THEN the system SHALL complete with materially fewer than ${top.loopTicks} loop ticks (for example by caching, indexing or batching the work each iteration repeats) and SHALL NOT be flagged as a hotspot.`,
    );
  }
  if (limited) {
    current.push(
      `1.${current.length + 1} WHEN execution reaches \`${limited.name}\` (line ${limited.line}, depth ${limited.depth}) THEN the system halts with TraceLimitExceeded after ${analysis.totalEvents} steps.`,
    );
    expected.push(
      `2.${expected.length + 1} WHEN \`${limited.name}\` runs THEN the system SHALL terminate normally within the step and time limits, with a bounded base case.`,
    );
  }
  if (thrown) {
    current.push(
      `1.${current.length + 1} WHEN \`${thrown.name}\` runs (line ${thrown.line}) THEN the system throws "${thrown.exception}".`,
    );
    expected.push(
      `2.${expected.length + 1} WHEN \`${thrown.name}\` runs with valid input THEN the system SHALL return a result without throwing.`,
    );
  }
  if (current.length === 0) {
    current.push(
      `1.1 WHEN the trace runs THEN the system shows no hotspot, exception or limit halt (${analysis.totalEvents} steps, max depth ${analysis.maxDepth}); no defect was observed.`,
    );
    expected.push('2.1 WHEN the trace runs THEN the system SHALL continue to complete without hotspots, exceptions or limit halts.');
  }

  unchanged.push(
    `3.1 WHEN the same inputs are processed THEN the system SHALL CONTINUE TO produce identical functional results.`,
    `3.2 WHEN frames other than ${culprit ? `\`${culprit.name}\`` : 'the affected frame'} execute THEN the system SHALL CONTINUE TO run with the same call structure (max depth ${analysis.maxDepth}).`,
    '3.3 WHEN healthy shallow frames execute THEN the system SHALL CONTINUE TO stay free of hotspot, exception and limit flags.',
  );

  return [
    `# Bugfix Requirements Document: ${slug}`,
    '',
    '## Introduction',
    '',
    analysis.diagnosticSummary,
    '',
    '## Bug Analysis',
    '',
    '### Current Behavior (Defect)',
    '',
    ...current,
    '',
    '### Expected Behavior (Correct)',
    '',
    ...expected,
    '',
    '### Unchanged Behavior (Regression Prevention)',
    '',
    ...unchanged,
    '',
  ].join('\n');
}
