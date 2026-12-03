import type { CallTreeNode, TraceAnalysisResult } from '@echotrace/core';
import { Crosshair } from 'lucide-react';
import type { ReactNode } from 'react';
import { isProfileKind } from '../ingest';
import type { ViewLanguage } from '../presets';

// ---------------------------------------------------------------------------------------------
// Header: the program, and the language of the code on screen.
// ---------------------------------------------------------------------------------------------

interface PickerProps {
  presets: readonly { id: string; label: string }[];
  presetId: string;
  importName: string | null;
  onPreset: (id: string) => void;
}

/** The program to trace. A native select, so it works the same with a mouse, a keyboard and a screen reader. */
export function ProgramPicker({ presets, presetId, importName, onPreset }: PickerProps) {
  const hunts = presets.filter((p) => p.id.startsWith('hunt'));
  const more = presets.filter((p) => !p.id.startsWith('hunt'));
  return (
    <div className="field field-inline">
      <label htmlFor="preset-select">Program</label>
      <select id="preset-select" value={presetId} onChange={(e) => onPreset(e.target.value)}>
        <optgroup label="Acoustic Bug Hunts">
          {hunts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </optgroup>
        <optgroup label="More programs">
          {more.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </optgroup>
        {importName && <option value="import">{`Imported: ${importName}`}</option>}
      </select>
    </div>
  );
}

interface LanguageProps {
  language: ViewLanguage;
  onLanguage: (language: ViewLanguage) => void;
  /** Profile data is read-only: its kind is shown and the select is disabled. */
  isProfile: boolean;
  profileLabel: string;
  pythonOffline: boolean;
}

export function LanguageField({ language, onLanguage, isProfile, profileLabel, pythonOffline }: LanguageProps) {
  return (
    <div className="field field-inline">
      <label htmlFor="language-select">Language</label>
      <select id="language-select" value={language} disabled={isProfile} onChange={(e) => onLanguage(e.target.value as ViewLanguage)}>
        {isProfile && <option value={language}>{profileLabel}</option>}
        <option value="javascript">JavaScript</option>
        <option value="typescript">TypeScript</option>
        <option value="python" disabled={pythonOffline}>
          {pythonOffline ? 'Python (offline)' : 'Python'}
        </option>
      </select>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Finding: what the run found, in one sentence, and the way to the culprit.
// ---------------------------------------------------------------------------------------------

export interface RunFacts {
  label: string;
  language: ViewLanguage;
  workerMs: number | null;
  wallMs: number;
  watchdog: boolean;
  error: string | null;
}

type Tone = 'calm' | 'hot' | 'fault';

function statusOf(analysis: TraceAnalysisResult): { word: string; tone: Tone } {
  if (analysis.haltedByLimit) return { word: 'Halted', tone: 'fault' };
  if (analysis.hasException) return { word: 'Fault', tone: 'fault' };
  if (analysis.hotspotCount > 0) return { word: 'Hotspot', tone: 'hot' };
  return { word: 'Healthy', tone: 'calm' };
}

function Fact({ label, value, hint, tone = 'calm', testId }: { label: string; value: string; hint?: string; tone?: Tone; testId?: string }) {
  return (
    <div className={`fact fact-${tone}`} {...(testId ? { 'data-testid': testId } : {})}>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        {hint && <span>{hint}</span>}
      </dd>
    </div>
  );
}

interface FindingProps {
  analysis: TraceAnalysisResult | null;
  shown: RunFacts | null;
  busy: boolean;
  runError: string | null;
  restarts: number;
  /** The frame behind the finding (halt, exception or top hotspot), or null when the run is healthy. */
  culprit: { name: string; line: number } | null;
  /** Eyes-Free Challenge Mode is on: the button must not give the answer away. */
  hideCulpritName: boolean;
  onGoToCulprit: () => void;
  /** Plain name of the program in the picker, and one sentence on what to listen for. */
  programTitle: string;
  brief: string;
  /** Set when the result on screen came from another program, or from the code before an edit. */
  staleNote: string | null;
  importStatus: string | null;
  importError: string | null;
}

function runStatusText(busy: boolean, shown: RunFacts | null): string {
  if (busy) return 'Tracing…';
  if (!shown) return 'No trace yet. Press Run trace (Ctrl+Enter), then Play sound to hear it.';
  if (isProfileKind(shown.language)) return `${shown.label}: profile parsed in the main thread (no Worker), wall ${Math.round(shown.wallMs)} ms.`;
  if (shown.workerMs === null) return `${shown.label}: Worker killed by watchdog, wall ${Math.round(shown.wallMs)} ms.`;
  return `${shown.label}: worker ${shown.workerMs.toFixed(1)} ms, wall ${Math.round(shown.wallMs)} ms.`;
}

export function FindingPane(props: FindingProps) {
  const { analysis, shown, busy, runError, restarts, culprit, hideCulpritName, onGoToCulprit, programTitle, brief, staleNote, importStatus, importError } = props;
  const status = analysis ? statusOf(analysis) : null;
  return (
    <section className="ws-pane ws-finding" id="ws-overview" aria-labelledby="results-heading">
      <div className="pane-head">
        <h3 id="results-heading">Finding</h3>
        <span className="pane-meta">{busy ? 'Tracing' : shown ? `${shown.label} (${shown.language})` : 'Not run yet'}</span>
      </div>
      <div className="pane-body finding-body">
        {/* What just went wrong, and whether the result below is out of date, come first: they are the newest news. */}
        {runError && (
          <p className="banner" data-testid="run-error">
            Run failed: {runError}
          </p>
        )}
        {importError && (
          <p className="banner" role="alert" data-testid="import-error">
            Import failed: {importError}
          </p>
        )}
        {staleNote && !busy && (
          <p className="finding-stale" data-testid="stale-note">
            {staleNote}
          </p>
        )}
        {analysis && status ? (
          <>
            <p className="summary" data-testid="summary" data-halted={analysis.haltedByLimit ? 'true' : 'false'} data-hotspots={analysis.hotspotCount} data-events={analysis.totalEvents}>
              {analysis.diagnosticSummary}
            </p>
            <div className="finding-row">
              {culprit && !busy && (
                <p className="finding-actions">
                  <button type="button" id="culprit-button" className="btn btn-primary" onClick={onGoToCulprit} data-testid="culprit-button">
                    <Crosshair size={18} aria-hidden="true" />
                    {hideCulpritName ? 'Go to the culprit in the call tree' : `Go to the culprit: ${culprit.name}, line ${culprit.line}`}
                  </button>
                </p>
              )}
              <dl className="facts">
                <Fact label="Steps" value={analysis.totalEvents.toLocaleString('en-US')} hint="of 5,000" testId="kpi-steps" />
                <Fact label="Deepest call" value={String(analysis.maxDepth)} />
                <Fact label="Hotspots" value={String(analysis.hotspotCount)} tone={analysis.hotspotCount > 0 ? 'hot' : 'calm'} />
                <Fact label="Status" value={status.word} tone={status.tone} testId="kpi-status" />
              </dl>
            </div>
          </>
        ) : (
          <div className="finding-empty">
            <p className="finding-program">{programTitle}</p>
            <p className="hunt-brief" data-testid="hunt-brief">
              {brief}
            </p>
          </div>
        )}
        {analysis?.haltedByLimit && (
          <p className="banner" data-testid="limit-banner">
            TraceLimitExceeded: execution was halted by the circuit breaker (maxSteps 5000, timeoutMs 2500).
          </p>
        )}
        {shown?.error && (
          <p className="banner banner-quiet" data-testid="user-error">
            User code error: {shown.error}
          </p>
        )}
        <p className="import-status" role="status" data-testid="import-status">
          {importStatus ?? ''}
        </p>
        <p
          className="run-status"
          data-testid="run-status"
          data-worker-ms={shown?.workerMs ?? ''}
          data-wall-ms={shown ? Math.round(shown.wallMs) : ''}
          data-watchdog={shown?.watchdog ? 'true' : 'false'}
        >
          {runStatusText(busy, shown)}
        </p>
        <p className={restarts > 0 ? 'restarts' : 'visually-hidden'} data-testid="restart-count" data-restarts={restarts}>
          Circuit breaker restarts: {restarts}
        </p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// The frame that is sounding or selected, shown in the sound track's bar.
// ---------------------------------------------------------------------------------------------

export function NowReadout({ node }: { node: CallTreeNode | undefined }) {
  const state = node ? (node.limitExceeded ? 'Halted' : node.exception !== null ? 'Fault' : node.isHotspot ? 'Hotspot' : 'Healthy') : '-';
  const tone = state === 'Halted' || state === 'Fault' ? 'fault' : state === 'Hotspot' ? 'hot' : 'calm';
  return (
    <dl className="readout" data-testid="active-frame">
      <div>
        <dt>Frame</dt>
        <dd>{node ? node.name : 'none'}</dd>
      </div>
      <div>
        <dt>Depth</dt>
        <dd>{node ? node.depth : '-'}</dd>
      </div>
      <div>
        <dt>Loop ticks</dt>
        <dd>{node ? node.loopTicks : '-'}</dd>
      </div>
      <div>
        <dt>State</dt>
        <dd className={`readout-${tone}`}>{state}</dd>
      </div>
    </dl>
  );
}

// ---------------------------------------------------------------------------------------------
// Status bar: the listening switches.
// ---------------------------------------------------------------------------------------------

/** A listening switch: a hollow ring (off) or filled disc (on), its name, and its key as a small cap (announced through aria-keyshortcuts). */
function ModeToggle({ id, pressed, onClick, keyName, children }: { id: string; pressed: boolean; onClick: () => void; keyName: string; children: ReactNode }) {
  return (
    <button type="button" id={id} className="btn btn-mode" aria-pressed={pressed} aria-keyshortcuts={keyName} onClick={onClick}>
      <span className="mode-name">{children}</span>
      <kbd className="mode-key" aria-hidden="true">
        {keyName}
      </kbd>
    </button>
  );
}

interface ModeProps {
  eyesFree: boolean;
  speechOn: boolean;
  muteAll: boolean;
  onEyesFree: () => void;
  onSpeech: () => void;
  onMute: () => void;
}

export function ModeSwitches({ eyesFree, speechOn, muteAll, onEyesFree, onSpeech, onMute }: ModeProps) {
  return (
    <div className="mode-group" role="group" aria-label="Listening modes">
      <ModeToggle id="eyes-free-toggle" pressed={eyesFree} onClick={onEyesFree} keyName="B">
        Eyes-Free Challenge Mode
      </ModeToggle>
      <ModeToggle id="speech-toggle" pressed={speechOn} onClick={onSpeech} keyName="S">
        {speechOn ? 'Speech: On' : 'Speech: Off, Earcons Only'}
      </ModeToggle>
      <ModeToggle id="mute-toggle" pressed={muteAll} onClick={onMute} keyName="M">
        Mute All Audio
      </ModeToggle>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Guide: what the pictures mean and which keys do what.
// ---------------------------------------------------------------------------------------------

const KEYS: readonly { keys: string; does: string }[] = [
  { keys: 'Ctrl + Enter', does: 'Run the trace (from the code editor)' },
  { keys: 'Ctrl + K', does: 'Search and run any action' },
  { keys: 'B', does: 'Eyes-Free Challenge Mode: hide the source' },
  { keys: 'S', does: 'Speech on or off (earcons only when off)' },
  { keys: 'M', does: 'Mute all sound' },
  { keys: 'Arrows', does: 'Walk the call tree; Left and Right close and open' },
  { keys: 'Alt + Down', does: 'Jump to the next hotspot' },
  { keys: 'Alt + Up', does: 'Jump to the parent call' },
  { keys: 'Home / End', does: 'First and last row of the call tree' },
  { keys: 'Left / Right', does: 'On these tabs: the previous or next view' },
  { keys: 'Esc', does: 'Close the workspace' },
];

export function GuidePanel() {
  return (
    <div className="ws-guide">
      <section aria-labelledby="legend-heading">
        <h3 id="legend-heading">What am I looking at?</h3>
        <dl className="legend-body">
          <div>
            <dt>Sound track</dt>
            <dd>Every sound of the run, left to right in time and low to high in pitch. Small blue notes are healthy calls, amber bursts are repeated work, a falling red line is a halt. A line follows the sound while it plays; select a note to find its call.</dd>
          </div>
          <div>
            <dt>Source code</dt>
            <dd>The program that ran. An amber bar follows the line being played. A red hatched bar marks the culprit.</dd>
          </div>
          <div>
            <dt>Call tree</dt>
            <dd>Every call that happened, as a tree you can walk with the keyboard. Alt and Down arrow jumps to the next hotspot.</dd>
          </div>
          <div>
            <dt>Radial sonar</dt>
            <dd>Each ring is one level of nesting. The spectrum around the edge is the live sound. Amber means a hotspot. The direction of the wedge only tells functions apart; it does not point at the bug.</dd>
          </div>
          <div>
            <dt>Flame view</dt>
            <dd>Wider bars did more work. Select a bar to jump to it in the call tree.</dd>
          </div>
        </dl>
      </section>
      <section aria-labelledby="keys-heading">
        <h3 id="keys-heading">Keyboard</h3>
        <dl className="ws-keys">
          {KEYS.map((k) => (
            <div key={k.keys}>
              <dt>
                <kbd className="key">{k.keys}</kbd>
              </dt>
              <dd>{k.does}</dd>
            </div>
          ))}
        </dl>
        <p className="muted ws-keys-note" data-testid="screen-reader-keys-note">
          With NVDA or JAWS in browse mode, the screen reader takes single letters first (B jumps to the next button). Press B, S and M while the call tree
          has focus, or press Ctrl + K and type the action. Go to the culprit, under the finding, moves focus straight into the call tree.
        </p>
      </section>
    </div>
  );
}
