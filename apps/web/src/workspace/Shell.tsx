import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface WorkspaceSection {
  id: string;
  label: string;
  Icon: LucideIcon;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Where focus goes when the workspace closes (the control that opened it). */
  onCloseFocus: () => void;
  /** The areas of the dashboard, in page order. Each needs a matching element with this id inside `children`. */
  sections: readonly WorkspaceSection[];
  /** Name of the program on screen, shown beside the title on wide screens. */
  program: string;
  /** Run, Play, Stop and Export. Pinned in the header on wide screens and docked at the bottom on narrow ones. */
  commands: ReactNode;
  /** Listening toggles and the Python engine status, at the foot of the sidebar. */
  side: ReactNode;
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
 * The full-window dashboard. A Radix dialog gives it what a screen-reader and keyboard user need from a mode switch:
 * a name, a focus trap, Escape to close, the page behind it hidden from assistive technology, and focus handed back to
 * whatever opened it. (The URL hash and Back button are handled by the caller.)
 *
 * Layout: a header across the top, a section sidebar on the left, and one scrolling canvas. The sidebar follows the
 * scroll position (aria-current marks the area in view) and its buttons scroll the canvas and move focus to the area.
 * Below 1100 px the sidebar becomes a strip of chips under the header.
 */
export function WorkspaceShell({ open, onOpenChange, onCloseFocus, sections, program, commands, side, children }: Props) {
  const [main, setMain] = useState<HTMLElement | null>(null);
  const [active, setActive] = useState(sections[0]?.id ?? '');
  /**
   * After a sidebar click the clicked area stays highlighted, even when it cannot reach the top of the canvas (the last
   * few areas cannot). The scroll-spy takes over again as soon as the visitor scrolls by hand.
   */
  const navigating = useRef(false);

  useEffect(() => {
    if (!main) return;
    let raf = 0;
    const measure = (): void => {
      raf = 0;
      if (navigating.current) return;
      const top = main.getBoundingClientRect().top;
      let current = sections[0]?.id ?? '';
      for (const s of sections) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top - top <= 140) current = s.id;
      }
      const scrollable = main.scrollHeight > main.clientHeight + 8;
      if (scrollable && main.scrollTop + main.clientHeight >= main.scrollHeight - 4) current = sections[sections.length - 1]?.id ?? current;
      setActive(current);
    };
    const onScroll = (): void => {
      if (raf === 0) raf = requestAnimationFrame(measure);
    };
    const byHand = (): void => {
      navigating.current = false;
    };
    main.addEventListener('scroll', onScroll, { passive: true });
    for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) main.addEventListener(type, byHand, { passive: true });
    measure();
    return () => {
      main.removeEventListener('scroll', onScroll);
      for (const type of ['wheel', 'touchmove', 'pointerdown', 'keydown']) main.removeEventListener(type, byHand);
      if (raf !== 0) cancelAnimationFrame(raf);
    };
  }, [main, sections]);

  const goArea = useCallback((id: string): void => {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    navigating.current = true;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    el.focus({ preventScroll: true });
    setActive(id);
  }, []);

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
            <p className="ws-program">
              <span>Program</span> <b>{program}</b>
            </p>
            {commands}
            <Dialog.Close className="btn ws-close">
              <X size={18} aria-hidden="true" />
              <span className="ws-close-label">Close workspace</span>
            </Dialog.Close>
          </header>

          <aside className="ws-side">
            <nav aria-label="Workspace sections">
              <p className="ws-side-label" aria-hidden="true">
                Sections
              </p>
              <ul className="ws-nav">
                {sections.map(({ id, label, Icon }) => (
                  <li key={id}>
                    <button type="button" className="ws-nav-item" aria-current={active === id ? 'true' : undefined} onClick={() => goArea(id)}>
                      <Icon size={19} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="ws-side-foot">{side}</div>
          </aside>

          <div className="ws-main" ref={setMain}>
            <div className="ws-flow">{children}</div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
