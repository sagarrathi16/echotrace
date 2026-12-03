export interface TranscriptEntry {
  id: number;
  time: string;
  text: string;
}

interface Props {
  /** The single settled announcement (debounced >= 180 ms) exposed to assistive tech. */
  announcement: string;
  entries: readonly TranscriptEntry[];
}

export function LiveTranscript({ announcement, entries }: Props) {
  return (
    <section className="panel" aria-labelledby="transcript-heading">
      <div className="panel-head">
        <h3 id="transcript-heading">Live transcript</h3>
      </div>
      {/* The only live region in the app: polite, never assertive. */}
      <div className="live-announcer" aria-live="polite" aria-atomic="true" data-testid="live-announcer">
        {announcement}
      </div>
      <ol className="transcript-log" aria-label="Transcript log" data-testid="transcript-log">
        {entries.map((e) => (
          <li key={e.id}>
            <time>{e.time}</time> {e.text}
          </li>
        ))}
      </ol>
    </section>
  );
}
