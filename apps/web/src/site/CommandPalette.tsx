import * as Dialog from '@radix-ui/react-dialog';
import { Command } from 'cmdk';
import { CornerDownLeft } from 'lucide-react';
import { useEffect } from 'react';

export interface PaletteAction {
  id: string;
  label: string;
  group: 'Go to' | 'Do';
  run: () => void;
  disabled?: boolean;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: readonly PaletteAction[];
}

/** Ctrl+K (Cmd+K) search: jump to any section or run any action. cmdk handles the listbox keys inside a Radix dialog. */
export function CommandPalette({ open, onOpenChange, actions }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  const groups: Array<PaletteAction['group']> = ['Go to', 'Do'];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="palette-overlay" />
        <Dialog.Content className="palette">
          <Dialog.Title className="visually-hidden">Search and actions</Dialog.Title>
          <Dialog.Description className="visually-hidden">Type to filter. Use the up and down arrow keys, then Enter. Escape closes.</Dialog.Description>
          <Command label="Search and actions" loop>
            <Command.Input placeholder="Type a section or an action, like run or mute" />
            <Command.List>
              <Command.Empty>Nothing matches. Try &quot;run&quot;, &quot;mute&quot; or &quot;faq&quot;.</Command.Empty>
              {groups.map((g) => (
                <Command.Group key={g} heading={g}>
                  {actions
                    .filter((a) => a.group === g)
                    .map((a) => (
                      <Command.Item
                        key={a.id}
                        value={a.label}
                        disabled={a.disabled}
                        onSelect={() => {
                          onOpenChange(false);
                          // let the dialog hand focus back first, then act
                          window.setTimeout(a.run, 60);
                        }}
                      >
                        {a.label}
                      </Command.Item>
                    ))}
                </Command.Group>
              ))}
            </Command.List>
          </Command>
          <p className="palette-hint">
            <span>
              <CornerDownLeft size={14} aria-hidden="true" /> Enter to choose
            </span>
            <span>Esc to close</span>
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
