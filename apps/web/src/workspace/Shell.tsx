import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where focus goes when the workspace closes (the control that opened it). */
  onCloseFocus: () => void;
  /** The program picker, beside the brand. */
  picker: ReactNode;
  /** Run, Play, Stop and Export. In the header on wide screens, docked at the bottom on phones. */
  commands: ReactNode;
  /** The caption line, the listening switches and the Python engine status, along the bottom edge. */
  status: ReactNode;
  children: ReactNode;
}

function Mark() {
  return (
    <svg className="ws-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14" stroke="#9aa8ff" strokeOpacity="0.45" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="8.5" stroke="#9aa8ff" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="3.4" fill="#ff8a3d" />
    </svg>
  );
}

/**
 * The full-window workspace, laid out like an instrument rather than a page: a header with the program and the
 * transport, the sound track across the top of the body, the work below it (finding, code, call tree, views), and a
 * status bar along the bottom with the caption line and the listening switches. On a desktop screen it all fits at once
 * and only the panes scroll; on narrow screens it becomes one scrolling column.
 *
 * A Radix dialog gives it what a screen-reader and keyboard user need from a mode switch: a name, a focus trap, Escape
 * to close, the page behind it hidden from assistive technology, and focus handed back to whatever opened it. (The URL
 * hash and the Back button are handled by the caller.)
 */
export function WorkspaceShell({ open, onOpenChange, onCloseFocus, picker, commands, status, children }: Props) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Content
          className="workspace"
          data-workspace="true"
          aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            onCloseFocus();
          }}
        >
          <header className="ws-head">
            <div className="ws-brand">
              <Mark />
              <Dialog.Title className="ws-title">EchoTrace workspace</Dialog.Title>
            </div>
            <div className="ws-picker">{picker}</div>
            {commands}
            <Dialog.Close className="btn ws-close">
              <X size={18} aria-hidden="true" />
              <span className="ws-close-label">Close workspace</span>
            </Dialog.Close>
          </header>
          <div className="ws-body">{children}</div>
          <div className="ws-status">{status}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
