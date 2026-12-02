import type { TraceDiffResult } from '@echotrace/core';
import { AnimatePresence, motion } from 'motion/react';

interface Props {
  diff: TraceDiffResult | null;
  /** Which run the playback cursor is currently inside (null when idle). */
  activeRun: 'A' | 'B' | null;
  busy: boolean;
  onCompare: () => void;
}

const signed = (n: number): string => (n > 0 ? `+${n}` : String(n));

/** Good changes (fewer steps, fewer hotspots, shallower) are the ones a patch should produce. */
function tone(n: number): 'better' | 'worse' | 'same' {
  return n < 0 ? 'better' : n > 0 ? 'worse' : 'same';
}

export function DiffCompareBar({ diff, activeRun, busy, onCompare }: Props) {
  const chips = diff
    ? [
        { key: 'steps', label: 'Steps', value: `${signed(diff.stepDelta)} (${signed(diff.stepDeltaPct)}%)`, tone: tone(diff.stepDelta) },
        { key: 'hotspots', label: 'Hotspots', value: signed(diff.hotspotDelta), tone: tone(diff.hotspotDelta) },
        { key: 'depth', label: 'Max depth', value: signed(diff.maxDepthDelta), tone: tone(diff.maxDepthDelta) },
      ]
    : [];

  return (
    <section className="panel diff-bar" aria-labelledby="diff-heading">
      <div className="diff-head">
        <div>
          <h2 id="diff-heading">Before and after</h2>
          <p className="muted diff-lede">Hear the slow lookup (Run A), a short pause, then the patched Map lookup (Run B).</p>
        </div>
        <button type="button" id="compare-button" className="btn" onClick={onCompare} disabled={busy}>
          Compare Run A vs Run B
        </button>
      </div>

      <AnimatePresence initial={false}>
        {diff && (
          <motion.div
            key="diff-result"
            className="diff-result"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
          >
            <div role="group" aria-label="Change from Run A to Run B">
            <dl className="diff-chips">
              {chips.map((c) => (
                <div key={c.key} className={`diff-chip diff-${c.tone}`}>
                  <dt>{c.label}</dt>
                  <dd>{c.value}</dd>
                </div>
              ))}
              {diff.haltedResolved && (
                <div className="diff-chip diff-better">
                  <dt>Halt</dt>
                  <dd>Resolved</dd>
                </div>
              )}
            </dl>
            </div>
            <p className="diff-now" data-testid="diff-now" data-run={activeRun ?? ''}>
              {activeRun ? `Playing Run ${activeRun}` : 'Playback idle'}
            </p>
            <p className="diff-text" data-testid="diff-summary">
              Run A vs Run B: {diff.summary}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
