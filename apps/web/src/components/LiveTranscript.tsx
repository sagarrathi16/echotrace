export interface TranscriptEntry {
  id: number;
  time: string;
  text: string;
}

/**
 * The workspace's only speaking live region: polite, never assertive, debounced >= 180 ms upstream (SpeechQueue).
 * It sits in the status bar, which is always on screen, so it doubles as a caption line for people who cannot hear the
 * sound. A live region must never live inside a hidden tab panel, or screen readers would not hear it.
 */
export function LiveCaption({ announcement }: { announcement: string }) {
  return (
    <p className="live-announcer" aria-live="polite" aria-atomic="true" data-testid="live-announcer" title={announcement || undefined}>
      {announcement}
    </p>
  );
}

/** Everything EchoTrace said, with the time it said it (the Transcript tab). Not a live region: the caption line is. */
export function TranscriptLog({ entries }: { entries: readonly TranscriptEntry[] }) {
  return (
    <div className="transcript">
      {entries.length === 0 && <p className="muted pane-empty">Everything EchoTrace says appears here with the time it said it.</p>}
      <ol className="transcript-log" aria-label="Transcript log" data-testid="transcript-log">
        {entries.map((e) => (
          <li key={e.id}>
            <time>{e.time}</time> {e.text}
          </li>
        ))}
      </ol>
    </div>
  );
}
