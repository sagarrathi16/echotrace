import type { CallTreeNode, SonificationCue, SonificationSchedule, TraceAnalysisResult, TraceDiffResult } from '@echotrace/core';
import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  diffTraces,
  flattenTree,
  scheduleDiffPlayback,
  sonifyAnalysis,
} from '@echotrace/core';
import { Square, Volume2, Zap } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SpeechQueue } from './audio/speech-queue';
import { AudioEngine } from './audio/webaudio-engine';
import { BugfixDrawer } from './components/BugfixDrawer';
import { CodeEditorPane } from './components/CodeEditorPane';
import { DiffCompareBar } from './components/DiffCompareBar';
import { EyesFreeCurtain } from './components/EyesFreeCurtain';
import { FlameRadar } from './components/FlameRadar';
import type { TranscriptEntry } from './components/LiveTranscript';
import { LiveCaption, TranscriptLog } from './components/LiveTranscript';
import { ProfileDropzone } from './components/ProfileDropzone';
import { PyodideStatusPill } from './components/PyodideStatusPill';
import { SoundTrack } from './components/SoundTrack';
import { TraceTreeGrid } from './components/TraceTreeGrid';
import { VisualSonarCanvas } from './components/VisualSonarCanvas';
import type { EchoTraceDiagnostics } from './diagnostics';
import { diagnosticsEnabled, installDiagnostics } from './diagnostics';
import type { IngestKind } from './ingest';
import { checkFileSize, importNote, ingestProfileText, isProfileKind } from './ingest';
import type { ViewLanguage } from './presets';
import { PRESETS } from './presets';
import type { PaletteAction } from './site/CommandPalette';
import { CommandPalette } from './site/CommandPalette';
import { Hero } from './site/Hero';
import { Launch } from './site/Launch';
import { Faq, Keys, SiteFooter } from './site/More';
import { SiteNav, goTo } from './site/Nav';
import { How, What, Who } from './site/Story';
import type { PyodideStatus } from './workers/protocol';
import { RunFailure } from './workers/protocol';
import { createTracerPool } from './workers/tracer-pool';
import { FindingPane, GuidePanel, LanguageField, ModeSwitches, NowReadout, ProgramPicker } from './workspace/Panels';
import { WorkspaceShell } from './workspace/Shell';
import type { TabSpec } from './workspace/Tabs';
import { Tabs, tabId } from './workspace/Tabs';

interface RunView {
  label: string;
  language: ViewLanguage;
  source: string;
  /** The program this run came from (a preset id, or 'import'), so A/B playback can keep the picker in step with the code. */
  presetId: string | null;
  analysis: TraceAnalysisResult;
  schedule: SonificationSchedule;
  wallMs: number;
  workerMs: number | null;
  watchdog: boolean;
  error: string | null;
}

/** What the polite live region says around a playback, so speech never talks over the sound for long. */
interface Narration {
  /** Said as the sound starts. Keep it short. */
  intro: string;
  /** Said when an A/B playback reaches Run B. */
  runB?: string;
  /** Said once the sound has finished. */
  outro: string;
}

function parentsWithChildren(roots: readonly CallTreeNode[]): Set<string> {
  const ids = new Set<string>();
  for (const n of flattenTree(roots)) if (n.children.length > 0) ids.add(n.id);
  return ids;
}

function culpritOf(analysis: TraceAnalysisResult): CallTreeNode | null {
  const all = flattenTree(analysis.rootNodes);
  const limit = all.find((n) => n.limitExceeded);
  if (limit) return limit;
  const thrown = all.find((n) => n.exception !== null);
  if (thrown) return thrown;
  return [...analysis.hotspotFrames].sort((a, b) => b.loopTicks - a.loopTicks || b.totalSteps - a.totalSteps)[0] ?? null;
}

/** Ids of every ancestor of `target` (the rows that must be expanded for it to show). Empty when there is no target. */
function pathToCulprit(all: readonly CallTreeNode[], target: CallTreeNode | null): Set<string> {
  const ids = new Set<string>();
  if (!target) return ids;
  const byId = new Map(all.map((n) => [n.id, n] as const));
  let cursor = target.parentId;
  while (cursor) {
    ids.add(cursor);
    cursor = byId.get(cursor)?.parentId ?? null;
  }
  return ids;
}

/** A frame in words. With `code`, the text of its source line follows, so a listener hears the line without leaving the tree. */
function describeNode(n: CallTreeNode, code?: string | null): string {
  const status = n.limitExceeded ? 'TraceLimitExceeded' : n.exception !== null ? `exception ${n.exception}` : n.isHotspot ? 'hotspot' : 'healthy';
  const count = (k: number, one: string, many: string): string => `${k} ${k === 1 ? one : many}`;
  const text = `${n.name}, line ${n.line}, ${count(n.selfSteps, 'step', 'steps')}, ${count(n.loopTicks, 'loop tick', 'loop ticks')}, ${status}`;
  return code ? `${text}. Code: ${code}` : text;
}

/** Longest source line read out with a frame. */
const MAX_SPOKEN_CODE = 140;

/** The trimmed text of `line` in a code run's source, or null for profile data, blank lines and lines out of range. */
function codeLineOf(view: Pick<RunView, 'language' | 'source'> | null, line: number): string | null {
  if (!view || isProfileKind(view.language)) return null;
  const text = view.source.split('\n')[line - 1]?.trim() ?? '';
  if (text === '') return null;
  return text.length > MAX_SPOKEN_CODE ? `${text.slice(0, MAX_SPOKEN_CODE)}...` : text;
}

/** A before/after result in plain spoken words (no arrows or percent signs for a screen reader to spell out). */
function spokenDiff(d: TraceDiffResult, a: TraceAnalysisResult, b: TraceAnalysisResult): string {
  const steps =
    d.stepDelta === 0
      ? `the same ${a.totalEvents} steps`
      : `${Math.abs(d.stepDelta)} ${d.stepDelta < 0 ? 'fewer' : 'more'} steps (${a.totalEvents} to ${b.totalEvents})`;
  const hotspots = a.hotspotCount === b.hotspotCount ? `hotspots stayed at ${a.hotspotCount}` : `hotspots went from ${a.hotspotCount} to ${b.hotspotCount}`;
  const halt = d.haltedResolved ? ', and the halt is gone' : d.haltDelta > 0 ? ', and it now halts' : '';
  return `Run B took ${steps}, ${hotspots}${halt}.`;
}

/** Plain names for the bundled programs, used when EchoTrace says what it is playing. */
const PLAIN_NAME: Record<string, string> = {
  'hunt1-a': 'the slow shopping cart',
  'hunt1-b': 'the fixed shopping cart',
  hunt2: 'the runaway Python loop',
  hunt3: 'the recorded slow checkout',
  ts: 'healthy TypeScript',
  'deep-calls': 'a chain of eight nested calls',
  'stress-loop': 'an endless loop',
  'stress-regex': 'a runaway regular expression',
  import: 'your imported file',
};

const sentenceCase = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Narration for playing one run: what is playing, then what it found. */
function singleNarration(view: RunView): Narration {
  const name = (view.presetId && PLAIN_NAME[view.presetId]) || 'your code';
  return { intro: `Playing ${name}.`, outro: `Done. ${view.analysis.diagnosticSummary}` };
}

/** Captions repeat per call ("Hotspot: findProduct, 3 loop ticks, line 4"); the part before the first comma names the frame. */
const captionKey = (cue: SonificationCue): string => `${cue.run ?? ''}:${cue.caption.split(',')[0] ?? cue.caption}`;

const PROFILE_LABEL: Record<IngestKind, string> = {
  cpuprofile: 'V8 .cpuprofile (profile data)',
  chrometrace: 'Chrome Trace JSON (profile data)',
  stacklog: 'Stack-trace log (profile data)',
};

/** The editor shows at most this many characters of an imported file; the full text is still what gets parsed. */
const PREVIEW_CHARS = 200_000;

function previewOf(text: string, bytes: number): string {
  if (text.length <= PREVIEW_CHARS) return text;
  return `${text.slice(0, PREVIEW_CHARS)}\n\n... Preview truncated. The full ${bytes.toLocaleString('en-US')} bytes are parsed when you run.\n`;
}

/** Plain-language picks shown above the full preset list. The ids match PRESETS. */
const HUNT_CARDS = [
  { id: 'hunt1-a', title: 'The slow shopping cart', text: 'A cart that searches the whole catalogue again for every item. Listen for the stutter.' },
  { id: 'hunt2', title: 'The runaway loop', text: 'Python that never ends. Watch EchoTrace stop it safely and play a stop chime.' },
  { id: 'hunt3', title: 'A real slow-down file', text: 'A recorded Chrome profile of a slow checkout. Land on the slowest function.' },
] as const;

const isTypingTarget = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);

export default function App() {
  const [pool] = useState(() => createTracerPool());
  const [engine] = useState(() => new AudioEngine());
  const diagRef = useRef<EchoTraceDiagnostics | null>(null);

  const [presetId, setPresetId] = useState('hunt1-a');
  const [language, setLanguage] = useState<ViewLanguage>('javascript');
  const [source, setSource] = useState(HUNT1_RUN_A_SOURCE);
  // Full text of a dropped/pasted import. The editor may only show a preview of it.
  const importedRef = useRef<{ kind: IngestKind; name: string; text: string } | null>(null);
  const [importName, setImportName] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [shown, setShown] = useState<RunView | null>(null);
  const [busy, setBusy] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  // The full-window workspace. Its open state mirrors the URL hash (#workspace), so Back, Forward and shared links work.
  const [workspaceOpen, setWorkspaceOpen] = useState(() => window.location.hash === '#workspace');
  const pushedRef = useRef(false);
  /** The control that opened the workspace, so closing it can hand focus back. */
  const openerRef = useRef<HTMLElement | null>(null);
  // While the workspace covers the page, the page behind it is not painted or animated (see console.css).
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-ws-open', workspaceOpen);
  }, [workspaceOpen]);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [diff, setDiff] = useState<TraceDiffResult | null>(null);
  const [activeRun, setActiveRun] = useState<'A' | 'B' | null>(null);
  /** The view shown in the workspace's tab panel (sonar, flame, compare, transcript, file, guide). */
  const [activeTab, setActiveTab] = useState('sonar');
  /**
   * The sounds drawn on the sound track: the run on screen, or the whole Run A + Run B schedule during and after a
   * comparison (A/B playback swaps the run on screen half way, but the track keeps showing both halves).
   */
  const [trackSchedule, setTrackSchedule] = useState<SonificationSchedule | null>(null);
  const [restarts, setRestarts] = useState(0);
  const [py, setPy] = useState<PyodideStatus>({ state: 'warming', progressPct: 0 });

  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeLine, setActiveLine] = useState<number | null>(null);
  const [activeCue, setActiveCue] = useState<SonificationCue | null>(null);

  const [eyesFree, setEyesFree] = useState(false);
  const [speechOn, setSpeechOn] = useState(false);
  const [muteAll, setMuteAll] = useState(false);

  const [announcement, setAnnouncement] = useState('');
  /**
   * The story page's own polite region. The workspace's live region is unmounted while the workspace is closed, so
   * without this the hero's "Hear a bug, then its fix" would play sound with no words at all for a screen reader.
   * It only takes announcements made while the workspace is closed.
   */
  const [pageAnnouncement, setPageAnnouncement] = useState('');
  const workspaceOpenRef = useRef(workspaceOpen);
  workspaceOpenRef.current = workspaceOpen;
  const [entries, setEntries] = useState<TranscriptEntry[]>([]);
  const entryId = useRef(0);
  /** Adds a line to the visible transcript log without sending it to the live region. */
  const logEntry = useCallback((text: string) => {
    setEntries((prev) => [...prev.slice(-199), { id: ++entryId.current, time: new Date().toLocaleTimeString(), text }]);
  }, []);
  const narrationRef = useRef<Narration | null>(null);
  /** Anomaly captions already logged during the current playback (one per frame and run, not one per call). */
  const loggedCaptions = useRef(new Set<string>());
  const compareRef = useRef<{ A: RunView; B: RunView } | null>(null);
  // The two most recent code runs, saved automatically so any edit can be compared with the run before it.
  const lastRunRef = useRef<RunView | null>(null);
  const [previousRun, setPreviousRun] = useState<RunView | null>(null);
  const [diffLabel, setDiffLabel] = useState('Run A vs Run B');
  const currentRunRef = useRef<'A' | 'B' | null>(null);
  const shownRef = useRef<RunView | null>(null);
  shownRef.current = shown;

  const speech = useMemo(
    () =>
      new SpeechQueue({
        synth: typeof window !== 'undefined' ? window.speechSynthesis : undefined,
        onAnnounce: (text) => {
          setAnnouncement(text);
          if (!workspaceOpenRef.current) setPageAnnouncement(text);
          logEntry(text);
        },
      }),
    [logEntry],
  );

  // Pyodide status + warm-up (never blocks the UI thread).
  useEffect(() => {
    const off = pool.python.onStatus((status) => setPy(status));
    pool.python.warm();
    if (diagnosticsEnabled()) diagRef.current = installDiagnostics();
    return () => {
      off();
      speech.dispose();
      engine.dispose();
      pool.dispose();
    };
  }, [pool, engine, speech]);

  const nodeIndex = useMemo(() => {
    const m = new Map<string, CallTreeNode>();
    if (shown) for (const n of flattenTree(shown.analysis.rootNodes)) m.set(n.id, n);
    return m;
  }, [shown]);

  const revealNode = useCallback(
    (id: string) => {
      setExpanded((prev) => {
        let next: Set<string> | null = null;
        let cursor = nodeIndex.get(id)?.parentId ?? null;
        while (cursor) {
          if (!prev.has(cursor)) (next ??= new Set(prev)).add(cursor);
          cursor = nodeIndex.get(cursor)?.parentId ?? null;
        }
        return next ?? prev;
      });
    },
    [nodeIndex],
  );

  // Highlight commit measurement (e2e diagnostics only).
  useLayoutEffect(() => {
    const diag = diagRef.current;
    if (!diag || activeLine === null || !playing) return;
    const last = diag.cursorLog[diag.cursorLog.length - 1];
    if (last && last.commitLagMs === null) {
      const cueOffset = activeCue?.offsetMs ?? 0;
      last.commitLagMs = Math.max(0, engine.elapsedMs() - cueOffset);
    }
  }, [activeLine, activeCue, playing, engine]);

  const adopt = useCallback((view: RunView) => {
    setShown(view);
    setTrackSchedule(view.schedule);
    const all = flattenTree(view.analysis.rootNodes);
    // Small trees open fully. Large trees open only the path down to the culprit, so the top hotspot is a visible row.
    const ids = all.length > 400 ? pathToCulprit(all, culpritOf(view.analysis)) : parentsWithChildren(view.analysis.rootNodes);
    setExpanded(ids);
    setActiveId(view.analysis.rootNodes[0]?.id ?? null);
    setActiveLine(null);
    setActiveCue(null);
  }, []);

  const execute = useCallback(
    async (label: string, lang: ViewLanguage, code: string, fromPreset: string | null): Promise<RunView> => {
      if (isProfileKind(lang)) {
        // Read-only profile data: strict JSON.parse / line reader inside @echotrace/core, no Worker, no eval.
        const t0 = performance.now();
        const text = importedRef.current?.text ?? code;
        const parsed = ingestProfileText(text);
        if (!parsed.ok) throw new Error(parsed.message);
        const analysis = parsed.analysis;
        return {
          label,
          language: parsed.kind,
          source: text,
          presetId: fromPreset,
          analysis,
          schedule: sonifyAnalysis(analysis),
          wallMs: performance.now() - t0,
          workerMs: null,
          watchdog: false,
          error: null,
        };
      }
      const outcome = lang === 'python' ? await pool.python.run('python', code) : await pool.js.run(lang, code);
      setRestarts(pool.js.restartCount + pool.python.restartCount);
      return {
        label,
        language: lang,
        source: code,
        presetId: fromPreset,
        analysis: outcome.analysis,
        schedule: sonifyAnalysis(outcome.analysis),
        wallMs: outcome.wallMs,
        workerMs: outcome.workerMs,
        watchdog: outcome.watchdogTriggered,
        error: outcome.error,
      };
    },
    [pool],
  );

  const stop = useCallback(() => {
    engine.stop();
    narrationRef.current = null;
    setPlaying(false);
    setActiveRun(null);
    currentRunRef.current = null;
  }, [engine]);

  const onRun = useCallback(async () => {
    stop();
    setBusy(true);
    setRunError(null);
    setDiff(null);
    compareRef.current = null;
    try {
      const view = await execute('Run', language, source, presetId);
      adopt(view);
      if (!isProfileKind(view.language)) {
        setPreviousRun(lastRunRef.current);
        lastRunRef.current = view;
      }
      speech.push(view.analysis.diagnosticSummary);
    } catch (err) {
      const message =
        err instanceof RunFailure ? (err.line ? `${err.message} (line ${err.line})` : err.message) : err instanceof Error ? err.message : String(err);
      setRunError(message);
      speech.push(`Run failed: ${message}`);
    } finally {
      setBusy(false);
      setRestarts(pool.js.restartCount + pool.python.restartCount);
    }
  }, [adopt, execute, language, pool, presetId, source, speech, stop]);

  const handleCue = useCallback(
    ({ cue, lagMs }: { cue: SonificationCue; lagMs: number }) => {
      if (cue.run && cue.run !== currentRunRef.current && compareRef.current) {
        currentRunRef.current = cue.run;
        setActiveRun(cue.run);
        const view = compareRef.current[cue.run];
        setShown(view);
        setSource(view.source);
        setLanguage(view.language);
        // Keep the program picker in step with the code on screen (Run B of Hunt 1 is its own preset).
        if (view.presetId) setPresetId(view.presetId);
        setExpanded(parentsWithChildren(view.analysis.rootNodes));
        if (cue.run === 'B' && narrationRef.current?.runB) speech.push(narrationRef.current.runB);
      }
      diagRef.current?.cursorLog.push({
        line: cue.line,
        nodeId: cue.nodeId,
        run: cue.run ?? null,
        emitLagMs: lagMs,
        commitLagMs: null,
      });
      setActiveCue(cue);
      setActiveLine(cue.line);
      setActiveId(cue.nodeId);
      // Anomaly-first captions go to the visible transcript, once per frame and run. They are kept out of the live
      // region on purpose: a screen reader reading them aloud would talk over the very sound the listener is hearing.
      // The spoken summary comes when the sound ends (see Narration).
      if (cue.timbre === 'sawtooth') {
        const key = captionKey(cue);
        if (!loggedCaptions.current.has(key)) {
          loggedCaptions.current.add(key);
          logEntry(cue.run ? `Run ${cue.run}. ${cue.caption}` : cue.caption);
        }
      }
    },
    [logEntry, speech],
  );

  // Ensure the cue's row is visible whenever playback moves the active node.
  useEffect(() => {
    if (playing && activeId) revealNode(activeId);
  }, [playing, activeId, revealNode]);

  const startPlayback = useCallback(
    async (schedule: SonificationSchedule, narration: Narration) => {
      if (diagRef.current) diagRef.current.lastSchedule = schedule;
      diagRef.current?.cursorLog.splice(0);
      narrationRef.current = narration;
      loggedCaptions.current = new Set();
      // Said at once, not after the debounce, so it is heard (and logged) before the first sound and caption.
      speech.push(narration.intro);
      speech.flush();
      setTrackSchedule(schedule);
      setPlaying(true);
      setHasPlayed(true);
      await engine.play(schedule, {
        onCue: handleCue,
        onEnd: () => {
          setPlaying(false);
          setActiveRun(null);
          currentRunRef.current = null;
          // Only a playback that ran to its end gets the closing summary (Stop cancels it).
          if (narrationRef.current === narration) speech.push(narration.outro);
          narrationRef.current = null;
        },
      });
    },
    [engine, handleCue, speech],
  );

  const onPlay = useCallback(async () => {
    if (!shown) return;
    currentRunRef.current = null;
    await startPlayback(shown.schedule, singleNarration(shown));
  }, [shown, startPlayback]);

  const onCompare = useCallback(async () => {
    stop();
    setBusy(true);
    setRunError(null);
    try {
      const a = await execute('Run A', 'javascript', HUNT1_RUN_A_SOURCE, 'hunt1-a');
      const b = await execute('Run B', 'javascript', HUNT1_RUN_B_SOURCE, 'hunt1-b');
      compareRef.current = { A: a, B: b };
      const d = diffTraces(a.analysis, b.analysis);
      setDiff(d);
      // The comparison replaces whatever was on screen (an import included), and the picker follows the run that plays.
      importedRef.current = null;
      setImportName(null);
      setImportError(null);
      setImportStatus(null);
      setPresetId('hunt1-a');
      setLanguage('javascript');
      setSource(HUNT1_RUN_A_SOURCE);
      adopt(a);
      setDiffLabel('Run A vs Run B');
      setActiveTab('compare');
      currentRunRef.current = 'A';
      setActiveRun('A');
      await startPlayback(scheduleDiffPlayback(a.schedule, b.schedule), {
        intro: 'Playing Run A, the slow shopping cart.',
        runB: 'Now Run B, the fixed shopping cart.',
        outro: `Done. ${spokenDiff(d, a.analysis, b.analysis)}`,
      });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [adopt, execute, startPlayback, stop]);

  /** Play the run before the latest one (A), a 300 ms gap, then the latest run (B), with the delta chips. */
  const onComparePrevious = useCallback(async () => {
    const a = previousRun;
    const b = lastRunRef.current;
    if (!a || !b) return;
    stop();
    setBusy(true);
    setRunError(null);
    try {
      compareRef.current = { A: a, B: b };
      const d = diffTraces(a.analysis, b.analysis);
      setDiff(d);
      setDiffLabel('Previous run vs current run');
      setActiveTab('compare');
      if (a.presetId) setPresetId(a.presetId);
      setLanguage(a.language);
      setSource(a.source);
      adopt(a);
      currentRunRef.current = 'A';
      setActiveRun('A');
      await startPlayback(scheduleDiffPlayback(a.schedule, b.schedule), {
        intro: 'Playing Run A, your previous run.',
        runB: 'Now Run B, your current run.',
        outro: `Done. ${spokenDiff(d, a.analysis, b.analysis)}`,
      });
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [adopt, previousRun, startPlayback, stop]);

  const onPreset = (id: string): void => {
    const p = PRESETS.find((x) => x.id === id);
    if (!p) return;
    stop();
    importedRef.current = null;
    setImportName(null);
    setImportError(null);
    setImportStatus(null);
    setPresetId(id);
    setLanguage(p.language);
    setSource(p.source);
  };

  const onImportText = useCallback(
    (text: string, name: string) => {
      const t0 = performance.now();
      const parsed = ingestProfileText(text);
      if (!parsed.ok) {
        setImportError(parsed.message);
        setImportStatus(null);
        speech.push(`Import failed: ${parsed.message}`);
        return;
      }
      stop();
      setRunError(null);
      setDiff(null);
      compareRef.current = null;
      importedRef.current = { kind: parsed.kind, name, text };
      setImportName(name);
      setImportError(null);
      setImportStatus(`Imported ${name}: ${PROFILE_LABEL[parsed.kind]}, ${parsed.bytes.toLocaleString('en-US')} bytes.`);
      setPresetId('import');
      setLanguage(parsed.kind);
      setSource(previewOf(text, parsed.bytes));
      adopt({
        label: 'Import',
        language: parsed.kind,
        source: text,
        presetId: 'import',
        analysis: parsed.analysis,
        schedule: sonifyAnalysis(parsed.analysis),
        wallMs: performance.now() - t0,
        workerMs: null,
        watchdog: false,
        error: null,
      });
      speech.push(parsed.analysis.diagnosticSummary);
    },
    [adopt, speech, stop],
  );

  const onImportReject = useCallback(
    (message: string) => {
      setImportError(message);
      setImportStatus(null);
      speech.push(`Import failed: ${message}`);
    },
    [speech],
  );

  const openWorkspace = useCallback(() => {
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !active.closest('[data-workspace]') && !active.closest('[role="dialog"]')) openerRef.current = active;
    if (window.location.hash !== '#workspace') {
      window.history.pushState(null, '', `${window.location.pathname}${window.location.search}#workspace`);
      pushedRef.current = true;
    }
    setWorkspaceOpen(true);
  }, []);

  const closeWorkspace = useCallback(() => {
    if (pushedRef.current) {
      pushedRef.current = false;
      window.history.back(); // the popstate listener below closes it, and the browser restores the scroll position
      return;
    }
    if (window.location.hash === '#workspace') window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    setWorkspaceOpen(false);
  }, []);

  useEffect(() => {
    const sync = (): void => {
      const open = window.location.hash === '#workspace';
      if (!open) pushedRef.current = false;
      setWorkspaceOpen(open);
    };
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, []);

  /** A file chosen or dropped on the story page: read it in the browser, then open the workspace to show the result (or the error). */
  const importFile = useCallback(
    async (file: File): Promise<void> => {
      const tooBig = checkFileSize(file.size, file.name);
      if (tooBig) {
        onImportReject(tooBig);
      } else {
        try {
          onImportText(await file.text(), file.name);
        } catch (err) {
          onImportReject(`Could not read ${file.name}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
      openWorkspace();
    },
    [onImportReject, onImportText, openWorkspace],
  );

  // A file dropped anywhere is imported: on the story page it opens the workspace with it, and inside the workspace it
  // works even while the "Open a file" view is not shown. (The drop zone handles its own drops first and marks them.)
  // A pasted log is handled here only on the story page; inside the workspace the drop zone's own paste listener runs.
  useEffect(() => {
    const onDragOver = (e: DragEvent): void => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); // required for drop to fire
    };
    const onDrop = (e: DragEvent): void => {
      if (e.defaultPrevented) return;
      const file = e.dataTransfer?.files.item(0);
      if (!file) return;
      e.preventDefault();
      void importFile(file);
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
  }, [importFile]);

  useEffect(() => {
    if (workspaceOpen) return;
    const onPaste = (e: ClipboardEvent): void => {
      if (isTypingTarget(e.target)) return;
      const file = e.clipboardData?.files.item(0);
      if (file) {
        e.preventDefault();
        void importFile(file);
        return;
      }
      const text = e.clipboardData?.getData('text/plain') ?? '';
      if (text.trim() === '') return;
      e.preventDefault();
      onImportText(text, 'pasted text');
      openWorkspace();
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [workspaceOpen, importFile, onImportText, openWorkspace]);

  const focusOpener = useCallback(() => {
    const el = openerRef.current;
    if (el?.isConnected) el.focus({ preventScroll: true });
  }, []);

  const onPresetRef = useRef(onPreset);
  onPresetRef.current = onPreset;
  const onPickStory = useCallback(
    (id: string) => {
      onPresetRef.current(id);
      openWorkspace();
    },
    [openWorkspace],
  );
  const isProfile = isProfileKind(language);
  const culprit = useMemo(() => (shown ? culpritOf(shown.analysis) : null), [shown]);
  // Only point at a culprit while the editor still shows the code that produced it.
  const culpritLine = !isProfile && !eyesFree && shown && !isProfileKind(shown.language) && shown.source === source && culprit ? culprit.line : null;

  const toggleEyesFree = useCallback(() => {
    setEyesFree((prev) => {
      const next = !prev;
      if (!next && culprit) {
        setActiveLine(culprit.line);
        speech.push(`Source revealed. Culprit: ${describeNode(culprit, codeLineOf(shownRef.current, culprit.line))}`);
      } else if (next) {
        speech.push('Eyes-Free Challenge Mode on. Source hidden.');
      }
      return next;
    });
  }, [culprit, speech]);

  const toggleSpeech = useCallback(() => {
    setSpeechOn((prev) => {
      speech.setSpeechEnabled(!prev);
      return !prev;
    });
  }, [speech]);

  const toggleMute = useCallback(() => {
    setMuteAll((prev) => {
      engine.setMuted(!prev);
      speech.setMuteAll(!prev);
      return !prev;
    });
  }, [engine, speech]);

  // Global shortcuts: B, S, M (ignored while typing in the editor).
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      // B, S and M belong to the workspace; on the story page they do nothing.
      if (!workspaceOpen) return;
      // A dialog opened above the workspace (the bugfix drawer, the command palette) owns the keyboard while it is open.
      if (document.querySelector('[role="dialog"]:not([data-workspace])')) return;
      const k = e.key.toLowerCase();
      if (k === 'b') {
        e.preventDefault();
        toggleEyesFree();
      } else if (k === 's') {
        e.preventDefault();
        toggleSpeech();
      } else if (k === 'm') {
        e.preventDefault();
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [workspaceOpen, toggleEyesFree, toggleSpeech, toggleMute]);

  const onActiveChange = useCallback(
    (id: string, via: 'keyboard' | 'pointer') => {
      const node = nodeIndex.get(id);
      setActiveId(id);
      if (!node) return;
      setActiveLine(node.line);
      // While the source is veiled (Eyes-Free Challenge Mode) the line's text is not read out either.
      speech.push(describeNode(node, eyesFree ? null : codeLineOf(shownRef.current, node.line)));
      if (via === 'keyboard' && !playing && shownRef.current) {
        const cue = shownRef.current.schedule.cues.find((c) => c.nodeId === id);
        if (cue) void engine.playCue(cue);
      }
    },
    [engine, eyesFree, nodeIndex, playing, speech],
  );

  const onToggle = useCallback((id: string, open: boolean) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });
  }, []);

  const onActivate = useCallback(
    (id: string) => {
      const cue = shownRef.current?.schedule.cues.find((c) => c.nodeId === id);
      if (cue) void engine.playCue(cue);
    },
    [engine],
  );

  /**
   * One action from the finding to the culprit: open its branch, make it the active row, move keyboard focus into the
   * call tree, play its sound and say what it is (with its line of code). Without this a keyboard user tabs through
   * about twenty controls to reach the tree, then walks it row by row.
   */
  const goToCulprit = useCallback(() => {
    const view = shownRef.current;
    if (!culprit || !view) return;
    revealNode(culprit.id);
    setActiveId(culprit.id);
    setActiveLine(culprit.line);
    speech.push(`Culprit: ${describeNode(culprit, eyesFree ? null : codeLineOf(view, culprit.line))}`);
    const cue = view.schedule.cues.find((c) => c.nodeId === culprit.id);
    if (cue && !playing) void engine.playCue(cue);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('ws-tree')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // The row exists once its branch has rendered, so focus the tree on the next frame.
    requestAnimationFrame(() => document.getElementById('trace-tree')?.focus({ preventScroll: true }));
  }, [culprit, engine, eyesFree, playing, revealNode, speech]);

  /**
   * A note on the sound track was clicked: select its frame, say what it is and play it. A note from the other half of
   * an A/B comparison first brings that run on screen, because frame ids are only unique within one run.
   */
  const onTrackSelect = useCallback(
    (cue: SonificationCue) => {
      let view = shownRef.current;
      const other = cue.run && compareRef.current ? compareRef.current[cue.run] : null;
      if (other && other !== view) {
        view = other;
        setShown(other);
        setSource(other.source);
        setLanguage(other.language);
        if (other.presetId) setPresetId(other.presetId);
        setExpanded(parentsWithChildren(other.analysis.rootNodes));
      } else {
        revealNode(cue.nodeId);
      }
      if (!view) return;
      const node = flattenTree(view.analysis.rootNodes).find((n) => n.id === cue.nodeId);
      setActiveId(cue.nodeId);
      if (!node) return;
      setActiveLine(node.line);
      speech.push(describeNode(node, eyesFree ? null : codeLineOf(view, node.line)));
      if (!playing) void engine.playCue(cue);
    },
    [engine, eyesFree, playing, revealNode, speech],
  );

  const elapsedMs = useCallback(() => engine.elapsedMs(), [engine]);

  /** Show a view in the tab panel and put keyboard focus on its tab (used by the command palette). */
  const showView = useCallback(
    (id: string) => {
      openWorkspace();
      setActiveTab(id);
      window.setTimeout(() => document.getElementById(tabId(id))?.focus(), 120);
    },
    [openWorkspace],
  );

  /** Select a bundled program, run it for real, and play it. Used by the "Hear it" buttons on the story sections. */
  const listenTo = useCallback(
    async (id: string) => {
      const p = PRESETS.find((x) => x.id === id);
      if (!p) return;
      stop();
      importedRef.current = null;
      setImportName(null);
      setImportError(null);
      setImportStatus(null);
      setPresetId(id);
      setLanguage(p.language);
      setSource(p.source);
      setBusy(true);
      setRunError(null);
      setDiff(null);
      compareRef.current = null;
      try {
        const view = await execute('Run', p.language, p.source, id);
        adopt(view);
        if (!isProfileKind(view.language)) {
          setPreviousRun(lastRunRef.current);
          lastRunRef.current = view;
        }
        currentRunRef.current = null;
        // The summary is said after the sound (the narration outro), not over it.
        await startPlayback(view.schedule, singleNarration(view));
      } catch (err) {
        const message = err instanceof RunFailure ? (err.line ? `${err.message} (line ${err.line})` : err.message) : err instanceof Error ? err.message : String(err);
        setRunError(message);
        speech.push(`Run failed: ${message}`);
      } finally {
        setBusy(false);
        setRestarts(pool.js.restartCount + pool.python.restartCount);
      }
    },
    [adopt, execute, pool, speech, startPlayback, stop],
  );

  // Stable identities, so the memoised page sections do not re-render on every playback cue.
  const onListen = useCallback((id: string) => void listenTo(id), [listenTo]);
  const getAnalyser = useCallback(() => engine.analyser, [engine]);
  const onHear = useCallback(() => void onCompare(), [onCompare]);
  const onLearn = useCallback(() => goTo('what'), []);
  const onOpenPalette = useCallback(() => setPaletteOpen(true), []);

  /** Jumps work from the story page and from inside the workspace: leave the workspace first, then scroll. */
  const leaveAndGo = (id: string): void => {
    if (workspaceOpen) {
      closeWorkspace();
      window.setTimeout(() => goTo(id), 150);
    } else {
      goTo(id);
    }
  };

  const paletteActions: PaletteAction[] = [
    { id: 'go-what', label: 'Go to: What it does', group: 'Go to', run: () => leaveAndGo('what') },
    { id: 'go-who', label: 'Go to: Who it is for', group: 'Go to', run: () => leaveAndGo('who') },
    { id: 'go-how', label: 'Go to: How it works', group: 'Go to', run: () => leaveAndGo('how') },
    { id: 'go-try', label: 'Go to: Try it yourself', group: 'Go to', run: () => leaveAndGo('try') },
    { id: 'go-keys', label: 'Go to: Keyboard shortcuts', group: 'Go to', run: () => leaveAndGo('keys') },
    { id: 'go-faq', label: 'Go to: Questions (FAQ)', group: 'Go to', run: () => leaveAndGo('faq') },
    { id: 'do-workspace', label: 'Open the workspace (full screen)', group: 'Do', disabled: workspaceOpen, run: openWorkspace },
    { id: 'do-hear', label: 'Hear a bug, then its fix', group: 'Do', disabled: busy, run: () => void onCompare() },
    {
      id: 'do-run',
      label: 'Run the trace',
      group: 'Do',
      disabled: busy,
      run: () => {
        openWorkspace();
        void onRun();
      },
    },
    {
      id: 'do-culprit',
      label: 'Go to the culprit in the call tree',
      group: 'Do',
      disabled: !culprit,
      run: () => {
        openWorkspace();
        window.setTimeout(goToCulprit, 300);
      },
    },
    { id: 'do-play', label: 'Play the sound again', group: 'Do', disabled: !shown || playing, run: () => void onPlay() },
    { id: 'do-stop', label: 'Stop the sound', group: 'Do', disabled: !playing, run: stop },
    { id: 'do-eyes', label: eyesFree ? 'Turn off blindfold mode' : 'Turn on blindfold mode', group: 'Do', run: toggleEyesFree },
    { id: 'do-speech', label: speechOn ? 'Turn spoken summaries off' : 'Turn spoken summaries on', group: 'Do', run: toggleSpeech },
    { id: 'do-mute', label: muteAll ? 'Unmute all sound' : 'Mute all sound', group: 'Do', run: toggleMute },
    {
      id: 'do-export',
      label: 'Export bugfix.md',
      group: 'Do',
      disabled: !shown,
      run: () => {
        openWorkspace();
        window.setTimeout(() => document.getElementById('bugfix-button')?.click(), 300);
      },
    },
    { id: 'view-sonar', label: 'Show the radial sonar', group: 'Do', run: () => showView('sonar') },
    { id: 'view-flame', label: 'Show the flame view', group: 'Do', run: () => showView('flame') },
    { id: 'view-compare', label: 'Show the before and after comparison', group: 'Do', run: () => showView('compare') },
    { id: 'view-transcript', label: 'Show the transcript of everything said', group: 'Do', run: () => showView('transcript') },
    { id: 'view-file', label: 'Open a file (profile or test log)', group: 'Do', run: () => showView('file') },
    { id: 'view-guide', label: 'Show the guide and the keyboard keys', group: 'Do', run: () => showView('guide') },
  ];
  const analysis = shown?.analysis ?? null;
  const activeNode = activeId ? nodeIndex.get(activeId) : undefined;
  const sonarLabel = activeNode
    ? `Radial echolocation sonar. Active frame ${activeNode.name} at depth ${activeNode.depth}${activeNode.isHotspot ? ', hotspot' : ''}.`
    : 'Radial echolocation sonar. No active frame.';

  const hunt = PRESETS.find((p) => p.id === presetId);
  const hasProfileLines = !isProfile;

  const heroPlaying = playing;

  /** What the finding pane calls the program in the picker, before the first run. */
  const programTitle = presetId === 'import' ? (importName ?? 'Your file') : sentenceCase(PLAIN_NAME[presetId] ?? hunt?.label ?? presetId);
  const brief =
    hunt?.brief ??
    (isProfile ? 'Imported data is read-only. Run parses it again; the call tree and the sound track show where the samples or frames pile up.' : 'Edit the code, then run a trace.');
  const plainName = (id: string | null): string => (id ? (PLAIN_NAME[id] ?? id) : 'another program');
  // The finding, the tree and the track keep showing the last run until the next one; say so when the picker or the code moved on.
  const staleNote =
    shown && !playing
      ? shown.presetId !== presetId
        ? `This is the last run of ${plainName(shown.presetId)}. Press Run trace to trace ${plainName(presetId)}.`
        : !isProfileKind(shown.language) && shown.source !== source
          ? 'You changed the code since this run. Press Run trace to trace it again.'
          : null
      : null;

  // Which note on the track is lit: the one sounding, or else the selected frame's (in the run that is on screen).
  const shownRun = compareRef.current ? (compareRef.current.B === shown ? 'B' : compareRef.current.A === shown ? 'A' : undefined) : undefined;
  let trackIndex = -1;
  if (trackSchedule) {
    if (playing && activeCue) trackIndex = trackSchedule.cues.indexOf(activeCue);
    else if (activeId) trackIndex = trackSchedule.cues.findIndex((c) => c.nodeId === activeId && (c.run === undefined || shownRun === undefined || c.run === shownRun));
  }

  const views: TabSpec[] = [
    {
      id: 'sonar',
      label: 'Sonar',
      content: (
        <div className="view-sonar">
          <VisualSonarCanvas
            analyser={engine.analyser}
            maxDepth={analysis?.maxDepth ?? 1}
            activeDepth={activeNode?.depth ?? null}
            activeNodeId={activeId}
            activeIsHotspot={activeNode?.isHotspot ?? false}
            label={sonarLabel}
          />
          <p className="muted view-note">Each ring is one level of calls. The bars around the edge are the live sound, and amber marks a hotspot.</p>
        </div>
      ),
    },
    {
      id: 'flame',
      label: 'Flame view',
      content: analysis ? (
        <FlameRadar roots={analysis.rootNodes} activeId={activeId} onSelect={(id) => onActiveChange(id, 'pointer')} />
      ) : (
        <p className="muted pane-empty">The flame view appears here after you run a trace.</p>
      ),
    },
    {
      id: 'compare',
      label: 'Compare',
      content: (
        <DiffCompareBar
          diff={diff}
          label={diffLabel}
          activeRun={activeRun}
          busy={busy}
          canComparePrevious={previousRun !== null}
          onCompare={() => void onCompare()}
          onComparePrevious={() => void onComparePrevious()}
        />
      ),
    },
    { id: 'transcript', label: 'Transcript', content: <TranscriptLog entries={entries} /> },
    { id: 'file', label: 'Open a file', content: <ProfileDropzone onText={onImportText} onReject={onImportReject} /> },
    { id: 'guide', label: 'Guide', content: <GuidePanel /> },
  ];

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteNav onOpenPalette={onOpenPalette} />

      <main id="main">
        <Hero
          getAnalyser={getAnalyser}
          playing={heroPlaying}
          activeRun={activeRun}
          hasPlayed={hasPlayed}
          busy={busy}
          onHear={onHear}
          onLearn={onLearn}
        />
        <What busy={busy} onListen={onListen} />
        <Who />
        <How />
        <Launch stories={HUNT_CARDS} onOpen={openWorkspace} onFile={importFile} onPick={onPickStory} />
        <Keys />
        <Faq />
        {/* The story page's polite region: what the hero and the "Hear it" buttons are playing, then what they found. */}
        <p className="visually-hidden" aria-live="polite" aria-atomic="true" data-testid="page-announcer">
          {pageAnnouncement}
        </p>
      </main>

      <SiteFooter />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} actions={paletteActions} />

      <WorkspaceShell
        open={workspaceOpen}
        onOpenChange={(next) => (next ? openWorkspace() : closeWorkspace())}
        onCloseFocus={focusOpener}
        picker={<ProgramPicker presets={PRESETS} presetId={presetId} importName={importName} onPreset={onPreset} />}
        commands={
          <div className="ws-cmds" role="group" aria-label="Trace actions">
            <button
              type="button"
              id="run-button"
              className="btn btn-primary"
              title="Run trace (Ctrl+Enter)"
              aria-keyshortcuts="Control+Enter"
              onClick={() => void onRun()}
              disabled={busy}
            >
              <Zap size={18} aria-hidden="true" />
              {busy ? 'Tracing…' : 'Run trace'}
            </button>
            <button type="button" id="play-button" className="btn" onClick={() => void onPlay()} disabled={!shown || playing}>
              <Volume2 size={18} aria-hidden="true" />
              Play sound
            </button>
            <button type="button" id="stop-button" className="btn" onClick={stop} disabled={!playing}>
              <Square size={16} aria-hidden="true" />
              <span className="btn-label">Stop</span>
            </button>
            <BugfixDrawer analysis={analysis} />
          </div>
        }
        status={
          <>
            <span className="ws-caption-label" aria-hidden="true">
              Captions
            </span>
            <LiveCaption announcement={announcement} />
            <ModeSwitches eyesFree={eyesFree} speechOn={speechOn} muteAll={muteAll} onEyesFree={toggleEyesFree} onSpeech={toggleSpeech} onMute={toggleMute} />
            <div className="ws-engine">
              <PyodideStatusPill state={py.state} detail={py.detail} progressPct={py.progressPct} />
            </div>
          </>
        }
      >
        <SoundTrack schedule={trackSchedule} activeIndex={trackIndex} playing={playing} elapsedMs={elapsedMs} onSelect={onTrackSelect} readout={<NowReadout node={activeNode} />} />

        <div className="ws-col ws-col-work">
          <FindingPane
            analysis={analysis}
            shown={shown}
            busy={busy}
            runError={runError}
            restarts={restarts}
            culprit={culprit}
            hideCulpritName={eyesFree}
            onGoToCulprit={goToCulprit}
            programTitle={programTitle}
            brief={brief}
            staleNote={staleNote}
            importStatus={importStatus}
            importError={importError}
          />
          <div className="ws-pane ws-code" id="ws-code">
            <CodeEditorPane
              source={source}
              onChange={setSource}
              activeLine={hasProfileLines ? activeLine : null}
              culpritLine={culpritLine}
              veiled={eyesFree}
              readOnly={isProfile}
              onRun={() => {
                if (!busy) void onRun();
              }}
              actions={
                <LanguageField
                  language={language}
                  onLanguage={setLanguage}
                  isProfile={isProfile}
                  profileLabel={isProfileKind(language) ? PROFILE_LABEL[language] : ''}
                  pythonOffline={py.state === 'offline'}
                />
              }
              {...(isProfileKind(language) ? { note: importNote(language) } : {})}
            >
              {eyesFree && <EyesFreeCurtain onReveal={toggleEyesFree} />}
            </CodeEditorPane>
          </div>
        </div>

        <div className="ws-col ws-col-look">
          <section className="ws-pane ws-tree" id="ws-tree" aria-labelledby="tree-heading">
            <div className="pane-head">
              <h3 id="tree-heading">Call tree</h3>
              <span className="pane-meta">Arrow keys walk it. Alt + Down finds the next hotspot.</span>
            </div>
            <div className="pane-body tree-body">
              {analysis ? (
                <TraceTreeGrid
                  roots={analysis.rootNodes}
                  expandedIds={expanded}
                  activeId={activeId}
                  onActiveChange={onActiveChange}
                  onToggle={onToggle}
                  onActivate={onActivate}
                  onAnnounce={(text) => speech.push(text)}
                />
              ) : (
                <p id="trace-tree" className="muted pane-empty" tabIndex={-1}>
                  The call tree appears here after you run a trace.
                </p>
              )}
            </div>
          </section>
          <div className="ws-pane ws-views">
            <Tabs label="Views" tabs={views} value={activeTab} onChange={setActiveTab} />
          </div>
        </div>
      </WorkspaceShell>
    </>
  );
}
