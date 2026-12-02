import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where focus goes when the workspace closes (the control that opened it). */
  onCloseFocus: () => void;
  /** Mode toggles and the Python status pill. */
  toolbar: ReactNode;
  children: ReactNode;
}

/**
 * The full-window workspace. A Radix dialog gives it what a screen-reader and keyboard user need from a mode switch:
 * a name, a focus trap, Escape to close, the page behind it hidden from assistive technology, and focus handed back to
 * whatever opened it. (The URL hash and Back button are handled by the caller.)
 */
export function WorkspaceShell({ open, onOpenChange, onCloseFocus, toolbar, children }: Props) {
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
          <header className="ws-bar">
            <Dialog.Title className="ws-title">EchoTrace workspace</Dialog.Title>
            <div className="ws-tools">{toolbar}</div>
            <Dialog.Close className="btn ws-close">
              <X size={18} aria-hidden="true" />
              Close workspace
            </Dialog.Close>
          </header>
          <div className="ws-body">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
