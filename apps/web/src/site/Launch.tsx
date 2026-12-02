import { PanelsTopLeft } from 'lucide-react';
import { memo } from 'react';
import { UploadButton } from './UploadButton';
import { Magnetic, WaveEdge } from './ui';

export interface Story {
  id: string;
  title: string;
  text: string;
}

interface Props {
  stories: readonly Story[];
  onOpen: () => void;
  onFile: (file: File) => void;
  /** Open the workspace with this bundled story selected. */
  onPick: (id: string) => void;
}

/** The landing page's way into the full-window workspace: open it, upload a file, or start from a story. */
function LaunchView({ stories, onOpen, onFile, onPick }: Props) {
  return (
    <section id="try" className="band try" aria-labelledby="try-title">
      <WaveEdge />
      <div className="wrap">
        <div className="section-head">
          <h2 id="try-title">Now try it yourself.</h2>
          <p>This is the real engine running in your browser, not a recording. Open the workspace, pick a story or bring your own file, then listen and look.</p>
        </div>

        <ol className="try-guide" aria-label="How to use the workspace">
          <li>
            <b>Pick a story</b>
            <span>Choose one below, or upload your own file.</span>
          </li>
          <li>
            <b>Run, then Play</b>
            <span>Run traces the code. Play lets you hear it.</span>
          </li>
          <li>
            <b>Look and listen</b>
            <span>Follow the radar, or walk the call tree with the arrow keys.</span>
          </li>
        </ol>

        <div className="launch">
          <div className="launch-copy">
            <h3>The workspace opens full screen.</h3>
            <p>Your code, the radar, the flame view and the call tree sit side by side. Press Esc, or the Back button, to return here.</p>
            <div className="launch-actions">
              <Magnetic>
                <button type="button" id="open-workspace" className="btn btn-primary btn-big" onClick={onOpen}>
                  <PanelsTopLeft size={22} aria-hidden="true" />
                  Open the workspace
                </button>
              </Magnetic>
              <UploadButton testId="launch-file-input" className="btn btn-big" onFile={onFile} />
            </div>
            <p className="launch-note">You can also drop a file anywhere on this page, or paste a log. Files are read in your browser and never uploaded.</p>
          </div>

          <ul className="launch-stories" aria-label="Start with a story">
            {stories.map((s) => (
              <li key={s.id}>
                <button type="button" className="story-card" onClick={() => onPick(s.id)}>
                  <b>{s.title}</b>
                  <span>{s.text}</span>
                  <span className="story-go">Open it in the workspace</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

export const Launch = memo(LaunchView);
