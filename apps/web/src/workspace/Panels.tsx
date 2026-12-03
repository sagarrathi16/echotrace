import type { TraceAnalysisResult } from '@echotrace/core';
import { Crosshair } from 'lucide-react';
import type { ReactNode } from 'react';
import { isProfileKind } from '../ingest';
import type { ViewLanguage } from '../presets';

/** A named area of the dashboard. The id is what the sidebar scrolls to; it takes focus when the sidebar button is used. */
export function Area({ id, className = '', children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <div id={id} className={`ws-area ${className}`.trim()} tabIndex={-1}>
      {children}
    </div>
  );
}

/** A dashboard card: a heading on the left, optional facts on the right. */
export function Card({ id, title, meta, className = '', children }: { id: string; title: string; meta?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`panel ws-card ${className}`.trim()} aria-labelledby={id}>
      <div className="panel-head">
        <h3 id={id}>{title}</h3>
        {meta}
      </div>
      {children}
    </section>
  );
}

// ---------------------------------------------------------------------------------------------
// Overview: the numbers first, then what they mean.
// ---------------------------------------------------------------------------------------------

export interface RunFacts {
  label: string;
  language: ViewLanguage;
  workerMs: number | null;
  wallMs: number;
  watchdog: boolean;
  error: string | null;
}

interface OverviewProps {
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
}

type Tone = 'calm' | 'hot' | 'fault' | 'idle';

function statusOf(analysis: TraceAnalysisResult | null): { word: string; hint: string; tone: Tone } {
  if (!analysis) return { word: 'No run yet', hint: 'Press Run trace', tone: 'idle' };
  if (analysis.haltedByLimit) return { word: 'Halted', hint: 'Stopped by the circuit breaker', tone: 'fault' };
  if (analysis.hotspotCount > 0) return { word: 'Hotspot', hint: 'Repeated work found', tone: 'hot' };
  return { word: 'Healthy', hint: 'No repeated work', tone: 'calm' };
}

function Tile({ label, value, hint, tone = 'calm', testId }: { label: string; value: string; hint: string; tone?: Tone; testId?: string }) {
  return (
    <div className={`kpi kpi-${tone}`} {...(testId ? { 'data-testid': testId } : {})}>
      <dt>{label}</dt>
      <dd>
        <strong>{value}</strong>
        <span>{hint}</span>
      </dd>
    </div>
  );
}

export function Overview({ analysis, shown, busy, runError, restarts, culprit, hideCulpritName, onGoToCulprit }: OverviewProps) {
  const status = statusOf(analysis);
  const time = shown
    ? isProfileKind(shown.language)
      ? { value: `${Math.round(shown.wallMs)} ms`, hint: 'Parsed in the page' }
      : shown.workerMs === null
        ? { value: `${Math.round(shown.wallMs)} ms`, hint: 'Worker was stopped' }
        : { value: `${shown.workerMs.toFixed(1)} ms`, hint: `Worker, ${Math.round(shown.wallMs)} ms wall` }
    : { value: '-', hint: 'Waiting for a run' };
  const dash = analysis === null;

  return (
    <>
      <section aria-label="Run metrics">
        <dl className="kpis">
          <Tile label="Steps traced" value={dash ? '-' : analysis.totalEvents.toLocaleString('en-US')} hint="Limit 5,000" tone={dash ? 'idle' : 'calm'} testId="kpi-steps" />
          <Tile label="Deepest call" value={dash ? '-' : String(analysis.maxDepth)} hint="Levels of nesting" tone={dash ? 'idle' : 'calm'} />
          <Tile label="Hotspots" value={dash ? '-' : String(analysis.hotspotCount)} hint="Repeated work" tone={dash ? 'idle' : analysis.hotspotCount > 0 ? 'hot' : 'calm'} />
          <Tile label="Run time" value={time.value} hint={time.hint} tone={shown ? 'calm' : 'idle'} />
          <Tile label="Status" value={status.word} hint={status.hint} tone={status.tone} />
        </dl>
      </section>

      <Card id="results-heading" title="Latest finding" className="ws-finding" meta={<span className="chip">{busy ? 'Tracing' : shown ? `${shown.label} (${shown.language})` : 'Idle'}</span>}>
        <p
          className="run-status"
          data-testid="run-status"
          data-worker-ms={shown?.workerMs ?? ''}
          data-wall-ms={shown ? Math.round(shown.wallMs) : ''}
          data-watchdog={shown?.watchdog ? 'true' : 'false'}
        >
          {busy
            ? 'Tracing…'
            : shown
              ? `${shown.label}: ${isProfileKind(shown.language) ? 'profile parsed in the main thread (no Worker)' : shown.workerMs === null ? 'Worker killed by watchdog' : `worker ${shown.workerMs.toFixed(1)} ms`}, wall ${Math.round(shown.wallMs)} ms.`
              : 'No trace yet. Choose a Bug Hunt and press Run trace.'}
        </p>
        {analysis && (
          <p className="summary" data-testid="summary" data-halted={analysis.haltedByLimit ? 'true' : 'false'} data-hotspots={analysis.hotspotCount} data-events={analysis.totalEvents}>
            {analysis.diagnosticSummary}
          </p>
        )}
        {analysis && culprit && !busy && (
          <p className="finding-actions">
            <button type="button" id="culprit-button" className="btn btn-primary" onClick={onGoToCulprit} data-testid="culprit-button">
              <Crosshair size={18} aria-hidden="true" />
              {hideCulpritName ? 'Go to the culprit in the call tree' : `Go to the culprit: ${culprit.name}, line ${culprit.line}`}
            </button>
          </p>
        )}
        {analysis?.haltedByLimit && (
          <p className="banner" data-testid="limit-banner">
            TraceLimitExceeded: execution was halted by the circuit breaker (maxSteps 5000, timeoutMs 2500).
          </p>
        )}
        {shown?.error && <p data-testid="user-error">User code error: {shown.error}</p>}
        {runError && (
          <p className="banner" data-testid="run-error">
            Run failed: {runError}
          </p>
        )}
        <p className="muted restarts" data-testid="restart-count" data-restarts={restarts}>
          Circuit breaker restarts: {restarts}
        </p>
      </Card>
    </>
  );
}

// ---------------------------------------------------------------------------------------------
// Program: choose what to trace.
// ---------------------------------------------------------------------------------------------

export interface HuntCard {
  id: string;
  title: string;
  text: string;
}

interface ProgramProps {
  cards: readonly HuntCard[];
  presetId: string;
  onPreset: (id: string) => void;
  presets: readonly { id: string; label: string }[];
  importName: string | null;
  language: ViewLanguage;
  onLanguage: (language: ViewLanguage) => void;
  languageLabel: (language: ViewLanguage) => string;
  isProfile: boolean;
  pythonOffline: boolean;
  brief: string;
}

export function ProgramPanel({ cards, presetId, onPreset, presets, importName, language, onLanguage, languageLabel, isProfile, pythonOffline, brief }: ProgramProps) {
  return (
    <Card id="program-heading" title="Choose a program" className="ws-program-card">
      <ul className="hunt-cards">
        {cards.map((c) => (
          <li key={c.id}>
            <button type="button" className="hunt-card" aria-pressed={presetId === c.id} onClick={() => onPreset(c.id)}>
              <b>{c.title}</b>
              <span>{c.text}</span>
              <span className="hunt-state">{presetId === c.id ? 'Selected' : 'Choose this story'}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="hunt-pick">
        <div className="field">
          <label htmlFor="preset-select">Acoustic Bug Hunt</label>
          <select id="preset-select" aria-describedby="hunt-brief" value={presetId} onChange={(e) => onPreset(e.target.value)}>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
            {importName && <option value="import">{`Imported: ${importName}`}</option>}
          </select>
        </div>
        <div className="field">
          <label htmlFor="language-select">Language</label>
          <select id="language-select" value={language} disabled={isProfile} onChange={(e) => onLanguage(e.target.value as ViewLanguage)}>
            {isProfile && <option value={language}>{languageLabel(language)}</option>}
            <option value="javascript">JavaScript</option>
            <option value="typescript">TypeScript</option>
            <option value="python" disabled={pythonOffline}>
              {pythonOffline ? 'Python (offline)' : 'Python'}
            </option>
          </select>
        </div>
      </div>
      <p className="hunt-brief" id="hunt-brief" data-testid="hunt-brief">
        {brief}
      </p>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------------
// Sidebar footer: listening modes.
// ---------------------------------------------------------------------------------------------

interface ModeProps {
  eyesFree: boolean;
  speechOn: boolean;
  muteAll: boolean;
  onEyesFree: () => void;
  onSpeech: () => void;
  onMute: () => void;
  engine: ReactNode;
}

/** A listening switch: its name, then its key as a small key cap (the key is announced through aria-keyshortcuts). */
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

export function SideFoot({ eyesFree, speechOn, muteAll, onEyesFree, onSpeech, onMute, engine }: ModeProps) {
  return (
    <>
      <div className="ws-side-block">
        <p className="ws-side-label" id="ws-modes-label">
          Listening
        </p>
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
      </div>
      {/* The pill says "Python Engine: ..." itself, so it needs no heading of its own. */}
      <div className="ws-side-block ws-engine">{engine}</div>
    </>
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
  { keys: 'Esc', does: 'Close the workspace' },
];

export function GuidePanel() {
  return (
    <div className="ws-guide-grid">
      <Card id="legend-heading" title="What am I looking at?">
        <dl className="legend-body">
          <div>
            <dt>Source code</dt>
            <dd>The program that ran. An amber bar follows the line being played. A red hatched bar marks the culprit.</dd>
          </div>
          <div>
            <dt>Radial sonar</dt>
            <dd>Each ring is one level of nesting. The spectrum around the edge is the live sound. Amber means a hotspot. The direction of the wedge only tells functions apart; it does not point at the bug.</dd>
          </div>
          <div>
            <dt>Flame view</dt>
            <dd>Wider bars did more work. Select a bar to jump to it in the call tree.</dd>
          </div>
          <div>
            <dt>Call tree</dt>
            <dd>Every call that happened, as a tree you can walk with the keyboard. Alt and Down arrow jumps to the next hotspot.</dd>
          </div>
        </dl>
      </Card>
      <Card id="keys-heading" title="Keyboard">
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
          has focus, or press Ctrl + K and type the action. Go to the culprit, under the latest finding, moves focus straight into the call tree.
        </p>
      </Card>
    </div>
  );
}
