import { Upload } from 'lucide-react';
import { useRef } from 'react';
import type { ChangeEvent, ReactNode } from 'react';

interface Props {
  /** Receives the chosen file. The caller checks its size and reads it in the browser; nothing is uploaded. */
  onFile: (file: File) => void;
  /** Unique per instance, so tests can address each hidden input. */
  testId: string;
  className?: string;
  children?: ReactNode;
}

/** A visible button that opens the native file picker. The input itself stays visually hidden. */
export function UploadButton({ onFile, testId, className = 'btn', children = 'Upload a file' }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const onChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.item(0);
    e.target.value = ''; // allow choosing the same file again
    if (file) onFile(file);
  };
  return (
    <>
      <button type="button" className={className} onClick={() => inputRef.current?.click()}>
        <Upload size={20} aria-hidden="true" />
        {children}
      </button>
      <input
        ref={inputRef}
        className="visually-hidden"
        data-testid={testId}
        type="file"
        accept=".cpuprofile,.json,.log,.txt,application/json,text/plain"
        tabIndex={-1}
        aria-label="Choose a profile or log file"
        onChange={onChange}
      />
    </>
  );
}
