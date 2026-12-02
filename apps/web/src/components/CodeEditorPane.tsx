import type { ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

/** Fixed metrics so the active-line highlight can be positioned without measuring text. */
export const LINE_HEIGHT_PX = 20;
const PAD_PX = 10;

interface Props {
  source: string;
  onChange: (value: string) => void;
  /** Source line (>= 1) currently driven by playback or keyboard stepping. */
  activeLine: number | null;
  veiled: boolean;
  /** Profile data (for example a V8 .cpuprofile) is shown read-only. */
  readOnly?: boolean;
  /** Explains why highlighting is off for profile data. Shown above the text. */
  note?: string;
  children?: ReactNode;
}

export function CodeEditorPane({ source, onChange, activeLine, veiled, readOnly = false, note, children }: Props) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  // Keep the active line visible inside the editor viewport.
  useEffect(() => {
    const el = areaRef.current;
    if (!el || activeLine === null) return;
    const top = PAD_PX + (activeLine - 1) * LINE_HEIGHT_PX;
    if (top < el.scrollTop || top + LINE_HEIGHT_PX > el.scrollTop + el.clientHeight) {
      el.scrollTop = Math.max(0, top - el.clientHeight / 2);
      setScrollTop(el.scrollTop);
    }
  }, [activeLine]);

  return (
    <section className="panel editor-panel" aria-labelledby="editor-heading">
      <div className="panel-head">
        <h2 id="editor-heading">{readOnly ? 'Profile data (read-only)' : 'Source code'}</h2>
        <span className="chip" data-testid="active-line-label">
          {activeLine === null ? 'Active line: none' : `Active line: ${activeLine}`}
        </span>
      </div>
      {note && (
        <p className="muted" id="editor-note" data-testid="editor-note">
          {note}
        </p>
      )}
      <div className="editor-stack">
        {/* `inert` removes the veiled source from focus order and the accessibility tree. */}
        <div className="editor-inner" inert={veiled}>
          {activeLine !== null && !veiled && (
            <div
              className="line-highlight"
              data-testid="active-line-highlight"
              data-line={activeLine}
              aria-hidden="true"
              style={{ top: PAD_PX + (activeLine - 1) * LINE_HEIGHT_PX - scrollTop, height: LINE_HEIGHT_PX }}
            />
          )}
          <label htmlFor="code-input" className="visually-hidden">
            {readOnly ? 'Profile JSON (read-only)' : 'Code to trace'}
          </label>
          <textarea
            id="code-input"
            ref={areaRef}
            className="code-input"
            value={source}
            spellCheck={false}
            wrap="off"
            readOnly={readOnly}
            aria-describedby={note ? 'editor-note' : undefined}
            onChange={(e) => onChange(e.target.value)}
            onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
          />
        </div>
        {children}
      </div>
    </section>
  );
}
