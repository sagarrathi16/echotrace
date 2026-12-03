import { FileUp } from 'lucide-react';
import type { ClipboardEvent as ReactClipboardEvent, DragEvent as ReactDragEvent } from 'react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { checkFileSize } from '../ingest';

interface Props {
  /** Raw text from a dropped file, a picked file, or a paste. The parent parses it (nothing leaves the browser). */
  onText: (text: string, sourceName: string) => void;
  /** Reported when a file is too large or cannot be read, before any parsing. */
  onReject: (message: string) => void;
  /** Error from the last import attempt. Rendered as an alert until the next success. */
  error: string | null;
  /** Success message from the last import. Rendered as a polite status. */
  status: string | null;
}

/** True when a paste/keypress target is somewhere the user is editing text, so a global paste must not hijack it. */
function isEditableTarget(t: EventTarget | null): boolean {
  if (!(t instanceof HTMLElement)) return false;
  if (t instanceof HTMLTextAreaElement) return !t.readOnly;
  if (t instanceof HTMLInputElement) return t.type !== 'file' && t.type !== 'button' && !t.readOnly;
  return t.isContentEditable || t.tagName === 'SELECT';
}

export function ProfileDropzone({ onText, onReject, error, status }: Props) {
  const headingId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const depth = useRef(0);

  const readFile = useCallback(
    async (file: File): Promise<void> => {
      const tooBig = checkFileSize(file.size, file.name);
      if (tooBig) {
        onReject(tooBig);
        return;
      }
      try {
        onText(await file.text(), file.name);
      } catch (err) {
        onReject(`Could not read ${file.name}: ${err instanceof Error ? err.message : String(err)}`);
      }
    },
    [onReject, onText],
  );

  const handleTransfer = useCallback(
    async (data: DataTransfer | null): Promise<void> => {
      if (!data) return;
      const file = data.files.item(0);
      if (file) {
        await readFile(file);
        return;
      }
      const text = data.getData('text/plain');
      if (text.trim() !== '') onText(text, 'pasted text');
      else onReject('Nothing to import: drop a .cpuprofile, Chrome Trace JSON, or a stack-trace log, or paste text.');
    },
    [onReject, onText, readFile],
  );

  const onDrop = (e: ReactDragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    depth.current = 0;
    setOver(false);
    void handleTransfer(e.dataTransfer);
  };
  const onDragEnter = (e: ReactDragEvent<HTMLDivElement>): void => {
    e.preventDefault();
    depth.current += 1;
    setOver(true);
  };
  const onDragOver = (e: ReactDragEvent<HTMLDivElement>): void => {
    e.preventDefault(); // required for the drop event to fire
    e.dataTransfer.dropEffect = 'copy';
  };
  const onDragLeave = (): void => {
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setOver(false);
  };
  const onPaste = (e: ReactClipboardEvent<HTMLDivElement>): void => {
    e.preventDefault();
    e.stopPropagation(); // the global listener below must not handle the same paste twice
    void handleTransfer(e.clipboardData);
  };

  // Paste anywhere on the page, except while the user is typing into an editable field.
  useEffect(() => {
    const onDocPaste = (e: ClipboardEvent): void => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
      void handleTransfer(e.clipboardData);
    };
    document.addEventListener('paste', onDocPaste);
    return () => document.removeEventListener('paste', onDocPaste);
  }, [handleTransfer]);

  const onPick = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.item(0);
    e.target.value = ''; // allow picking the same file again
    if (file) void readFile(file);
  };

  return (
    <section className="panel dropzone-panel" aria-labelledby={headingId} data-testid="profile-dropzone-panel">
      <div className="panel-head">
        <h3 id={headingId}>Bring your own trace</h3>
      </div>
      <div
        className={`dropzone${over ? ' dropzone-over' : ''}`}
        data-testid="profile-dropzone"
        data-over={over ? 'true' : 'false'}
        role="group"
        aria-label="Profile or stack-trace drop area"
        aria-describedby={hintId}
        tabIndex={0}
        onDrop={onDrop}
        onDragEnter={onDragEnter}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onPaste={onPaste}
      >
        <span className="dropzone-icon" aria-hidden="true">
          <FileUp size={26} strokeWidth={1.8} />
        </span>
        <p id={hintId} className="dropzone-hint">
          Drop a V8 <code>.cpuprofile</code>, Chrome Trace JSON (up to 5 MiB), or a Node, Python, Vitest or Pytest failure log here. You can also focus this box and
          paste. The file is read in your browser and is never uploaded.
        </p>
        <button type="button" className="btn" onClick={() => inputRef.current?.click()}>
          Choose a file
        </button>
        <input
          ref={inputRef}
          className="visually-hidden"
          data-testid="profile-file-input"
          type="file"
          accept=".cpuprofile,.json,.log,.txt,application/json,text/plain"
          tabIndex={-1}
          aria-label="Choose a profile or log file"
          onChange={onPick}
        />
      </div>
      {error && (
        <p className="banner" role="alert" data-testid="import-error">
          Import failed: {error}
        </p>
      )}
      <p className="muted dropzone-status" role="status" data-testid="import-status">
        {status ?? ''}
      </p>
    </section>
  );
}
