import { motion, useScroll } from 'motion/react';
import { Menu, Search, X } from 'lucide-react';
import { memo, useState } from 'react';
import { PyodideStatusPill } from '../components/PyodideStatusPill';
import type { PyodideStatus } from '../workers/protocol';

/** Scrolls to a section id, smoothly unless the visitor asked for less motion. Also moves focus so keyboard users land there. */
export function goTo(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
}

const LINKS = [
  { id: 'what', label: 'What it does' },
  { id: 'who', label: 'Who it is for' },
  { id: 'how', label: 'How it works' },
  { id: 'try', label: 'Try it' },
  { id: 'faq', label: 'Questions' },
] as const;

function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <circle cx="16" cy="16" r="14" stroke="#9aa8ff" strokeOpacity="0.45" strokeWidth="1.6" />
      <circle cx="16" cy="16" r="8.5" stroke="#9aa8ff" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="3.4" fill="#ff8a3d" />
    </svg>
  );
}

interface NavProps {
  onOpenPalette: () => void;
  /** Python engine status. Shown here only while the workspace is closed (the workspace shows its own). */
  py: PyodideStatus;
  hidePill: boolean;
}

function SiteNavView({ onOpenPalette, py, hidePill }: NavProps) {
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();

  return (
    <header className="site-nav">
      <div className="wrap nav-inner">
        <a className="brand" href="#top" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }} aria-label="EchoTrace, back to top">
          <BrandMark />
          EchoTrace
        </a>
        <nav aria-label="Main">
          <ul className="nav-links" id="nav-links" data-open={open}>
            {LINKS.map((l) => (
              <li key={l.id}>
                <a
                  href={`#${l.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(false);
                    goTo(l.id);
                  }}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="nav-tools">
          {!hidePill && (
            <div className="nav-pill">
              <PyodideStatusPill state={py.state} detail={py.detail} progressPct={py.progressPct} />
            </div>
          )}
          <button type="button" className="btn nav-search" onClick={onOpenPalette} aria-label="Search and actions Ctrl K" aria-keyshortcuts="Control+K Meta+K">
            <Search size={18} aria-hidden="true" />
            <span className="search-label">Search and actions</span>
            {' '}
            <kbd className="key" aria-hidden="true">
              Ctrl K
            </kbd>
          </button>
          <button
            type="button"
            className="btn nav-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            aria-expanded={open}
            aria-controls="nav-links"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            <span>{open ? 'Close menu' : 'Menu'}</span>
          </button>
        </div>
      </div>
      <motion.div className="nav-progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
    </header>
  );
}

export const SiteNav = memo(SiteNavView);
