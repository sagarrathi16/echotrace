import { FileDown } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { generateBugfixSpec } from '@echotrace/core';
import type { TraceAnalysisResult } from '@echotrace/core';
import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';

interface Props {
  analysis: TraceAnalysisResult | null;
}

type Notice = { kind: 'ok' | 'error'; text: string } | null;

function download(filename: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Preview, copy and download the Kiro bugfix.md generated from the trace on screen. */
export function BugfixDrawer({ analysis }: Props) {
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const markdown = useMemo(() => (analysis ? generateBugfixSpec(analysis) : ''), [analysis]);

  const copy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(markdown);
      setNotice({ kind: 'ok', text: 'Copied bugfix.md to the clipboard.' });
    } catch {
      setNotice({ kind: 'error', text: 'Copy was blocked by the browser. Select the preview text and copy it by hand, or use Download.' });
    }
  };

  const save = (): void => {
    download('bugfix.md', markdown);
    setNotice({ kind: 'ok', text: 'Downloaded bugfix.md.' });
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNotice(null);
      }}
    >
      <Dialog.Trigger asChild>
        <button type="button" id="bugfix-button" className="btn" disabled={!analysis}>
          <FileDown size={18} aria-hidden="true" />
          <span className="btn-label">Export bugfix.md</span>
        </button>
      </Dialog.Trigger>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="drawer-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount>
              <motion.aside
                className="drawer"
                data-testid="bugfix-drawer"
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', stiffness: 420, damping: 42 }}
              >
                <header className="drawer-head">
                  <div>
                    <Dialog.Title className="drawer-title">Kiro bugfix spec</Dialog.Title>
                    <Dialog.Description className="muted drawer-desc">
                      Written from the trace on screen: the defect, the behavior you want, and what must not change. Drop it into a Kiro bugfix spec.
                    </Dialog.Description>
                  </div>
                  <Dialog.Close asChild>
                    <button type="button" className="btn btn-quiet" id="bugfix-close">
                      Close
                    </button>
                  </Dialog.Close>
                </header>

                <pre className="drawer-preview" tabIndex={0} aria-label="bugfix.md preview" data-testid="bugfix-preview">
                  {markdown}
                </pre>

                <div className="drawer-actions">
                  <button type="button" id="bugfix-copy" className="btn btn-primary" onClick={() => void copy()}>
                    Copy markdown
                  </button>
                  <button type="button" id="bugfix-download" className="btn" onClick={save}>
                    Download bugfix.md
                  </button>
                </div>
                <p role="status" className={`drawer-notice${notice?.kind === 'error' ? ' drawer-notice-error' : ''}`} data-testid="bugfix-notice">
                  {notice?.text ?? ''}
                </p>
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
