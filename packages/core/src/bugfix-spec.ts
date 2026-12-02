import { flattenTree } from './analyzer.js';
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
    const related = new Map<string, number>();
    for (const h of hotspots) if (h.id !== top.id) related.set(h.name, (related.get(h.name) ?? 0) + 1);
    const relatedText =
      related.size > 0
        ? ` Related hotspot frames: ${[...related].map(([name, count]) => `\`${name}\` x${count}`).join(', ')}.`
        : '';
    current.push(
      `1.1 WHEN \`${top.name}\` runs (line ${top.line}, depth ${top.depth}) THEN the system executes ${top.loopTicks} loop ticks and ${top.totalSteps} total steps, flagged as a hotspot (${analysis.hotspotCount} hotspot frame(s), ${analysis.totalEvents} steps overall).${relatedText}`,
    );
    expected.push(
      `2.1 WHEN \`${top.name}\` runs with the same input THEN the system SHALL complete with materially fewer than ${top.loopTicks} loop ticks (for example by replacing per-item lookups with a single indexed lookup) and SHALL NOT be flagged as a hotspot.`,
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
