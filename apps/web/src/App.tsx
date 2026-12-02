import type { CallTreeNode, SonificationCue, SonificationSchedule, TraceAnalysisResult, TraceDiffResult } from '@echotrace/core';
import {
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  diffTraces,
  flattenTree,
  scheduleDiffPlayback,
  sonifyAnalysis,
} from '@echotrace/core';
import * as Accordion from '@radix-ui/react-accordion';
import { Plus } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { SpeechQueue } from './audio/speech-queue';
import { AudioEngine } from './audio/webaudio-engine';
import { BugfixDrawer } from './components/BugfixDrawer';
import { CodeEditorPane } from './components/CodeEditorPane';
import { DiffCompareBar } from './components/DiffCompareBar';
import { EyesFreeCurtain } from './components/EyesFreeCurtain';
import { FlameRadar } from './components/FlameRadar';
import type { TranscriptEntry } from './components/LiveTranscript';
import { LiveTranscript } from './components/LiveTranscript';
import { ProfileDropzone } from './components/ProfileDropzone';
import { PyodideStatusPill } from './components/PyodideStatusPill';
import { TraceTreeGrid } from './components/TraceTreeGrid';
import { VisualSonarCanvas } from './components/VisualSonarCanvas';
import type { EchoTraceDiagnostics } from './diagnostics';
import { diagnosticsEnabled, installDiagnostics } from './diagnostics';
import type { IngestKind } from './ingest';
import { checkFileSize, importNote, ingestProfileText, isProfileKind } from './ingest';
import type { ViewLanguage } from './presets';
import { PRESETS } from './presets';
import { CommandPalette } from './site/CommandPalette';
import type { PaletteAction } from './site/CommandPalette';
import { Hero } from './site/Hero';
import { Faq, Keys, SiteFooter } from './site/More';
import { SiteNav, goTo } from './site/Nav';
import { How, What, Who } from './site/Story';
import { Launch } from './site/Launch';
import { WorkspaceShell } from './site/WorkspaceShell';
import type { PyodideStatus } from './workers/protocol';
import { RunFailure } from './workers/protocol';
import { createTracerPool } from './workers/tracer-pool';

interface RunView {
  label: string;
  language: ViewLanguage;
  source: string;
  analysis: TraceAnalysisResult;
  schedule: SonificationSchedule;
  wallMs: number;
  workerMs: number | null;
  watchdog: boolean;
  error: string | null;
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

function describeNode(n: CallTreeNode): string {
  const status = n.limitExceeded ? 'TraceLimitExceeded' : n.exception !== null ? `exception ${n.exception}` : n.isHotspot ? 'hotspot' : 'healthy';
  return `${n.name}, line ${n.line}, ${n.selfSteps} steps, ${n.loopTicks} loop ticks, ${status}`;
}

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
  const [entries, setEntries] = useState<TranscriptEntry[]>([]);
  const entryId = useRef(0);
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
          setEntries((prev) => [...prev.slice(-199), { id: ++entryId.current, time: new Date().toLocaleTimeString(), text }]);
        },
      }),
    [],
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
    const all = flattenTree(view.analysis.rootNodes);
    // Small trees open fully. Large trees open only the path down to the culprit, so the top hotspot is a visible row.
    const ids = all.length > 400 ? pathToCulprit(all, culpritOf(view.analysis)) : parentsWithChildren(view.analysis.rootNodes);
    setExpanded(ids);
    setActiveId(view.analysis.rootNodes[0]?.id ?? null);
    setActiveLine(null);
    setActiveCue(null);
  }, []);

  const execute = useCallback(
    async (label: string, lang: ViewLanguage, code: string): Promise<RunView> => {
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
      const view = await execute('Run', language, source);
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
  }, [adopt, execute, language, pool, source, speech, stop]);

  const handleCue = useCallback(
    ({ cue, lagMs }: { cue: SonificationCue; lagMs: number }) => {
      if (cue.run && cue.run !== currentRunRef.current && compareRef.current) {
        currentRunRef.current = cue.run;
        setActiveRun(cue.run);
        const view = compareRef.current[cue.run];
        setShown(view);
        setSource(view.source);
        setLanguage(view.language);
        setExpanded(parentsWithChildren(view.analysis.rootNodes));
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
      // Anomaly-first: only hotspots and halts reach the live region during playback.
      if (cue.timbre === 'sawtooth') speech.push(cue.caption);
    },
    [speech],
  );

  // Ensure the cue's row is visible whenever playback moves the active node.
  useEffect(() => {
    if (playing && activeId) revealNode(activeId);
  }, [playing, activeId, revealNode]);

  const startPlayback = useCallback(
    async (schedule: SonificationSchedule) => {
      if (diagRef.current) diagRef.current.lastSchedule = schedule;
      diagRef.current?.cursorLog.splice(0);
      setPlaying(true);
      setHasPlayed(true);
      await engine.play(schedule, {
        onCue: handleCue,
        onEnd: () => {
          setPlaying(false);
          setActiveRun(null);
          currentRunRef.current = null;
        },
      });
    },
    [engine, handleCue],
  );

  const onPlay = useCallback(async () => {
    if (!shown) return;
    currentRunRef.current = null;
    await startPlayback(shown.schedule);
  }, [shown, startPlayback]);

  const onCompare = useCallback(async () => {
    stop();
    setBusy(true);
    setRunError(null);
    try {
      const a = await execute('Run A', 'javascript', HUNT1_RUN_A_SOURCE);
      const b = await execute('Run B', 'javascript', HUNT1_RUN_B_SOURCE);
      compareRef.current = { A: a, B: b };
      const d = diffTraces(a.analysis, b.analysis);
      setDiff(d);
      setLanguage('javascript');
      setSource(HUNT1_RUN_A_SOURCE);
      adopt(a);
      setDiffLabel('Run A vs Run B');
      speech.push(`Run A versus Run B. ${d.summary}`);
      currentRunRef.current = 'A';
      setActiveRun('A');
      await startPlayback(scheduleDiffPlayback(a.schedule, b.schedule));
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [adopt, execute, speech, startPlayback, stop]);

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
      setLanguage(a.language);
      setSource(a.source);
      adopt(a);
      speech.push(`Previous run versus current run. ${d.summary}`);
      currentRunRef.current = 'A';
      setActiveRun('A');
      await startPlayback(scheduleDiffPlayback(a.schedule, b.schedule));
    } catch (err) {
      setRunError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [adopt, previousRun, speech, startPlayback, stop]);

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

  // On the story page (workspace closed) a pasted log or a dropped file goes straight into the workspace.
  // While the workspace is open its own drop zone handles both.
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
    const onDragOver = (e: DragEvent): void => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); // required for drop to fire
    };
    const onDrop = (e: DragEvent): void => {
      const file = e.dataTransfer?.files.item(0);
      if (!file) return;
      e.preventDefault();
      void importFile(file);
    };
    document.addEventListener('paste', onPaste);
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('drop', onDrop);
    return () => {
      document.removeEventListener('paste', onPaste);
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('drop', onDrop);
    };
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
        speech.push(`Source revealed. Culprit: ${describeNode(culprit)}`);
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
      speech.push(describeNode(node));
      if (via === 'keyboard' && !playing && shownRef.current) {
        const cue = shownRef.current.schedule.cues.find((c) => c.nodeId === id);
        if (cue) void engine.playCue(cue);
      }
    },
    [engine, nodeIndex, playing, speech],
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
        const view = await execute('Run', p.language, p.source);
        adopt(view);
        if (!isProfileKind(view.language)) {
          setPreviousRun(lastRunRef.current);
          lastRunRef.current = view;
        }
        speech.push(view.analysis.diagnosticSummary);
        currentRunRef.current = null;
        await startPlayback(view.schedule);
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
  ];
  const analysis = shown?.analysis ?? null;
  const activeNode = activeId ? nodeIndex.get(activeId) : undefined;
  const sonarLabel = activeNode
    ? `Radial echolocation sonar. Active frame ${activeNode.name} at depth ${activeNode.depth}${activeNode.isHotspot ? ', hotspot' : ''}.`
    : 'Radial echolocation sonar. No active frame.';

  const hunt = PRESETS.find((p) => p.id === presetId);
  const hasProfileLines = !isProfile;

  const heroPlaying = playing;

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <SiteNav onOpenPalette={onOpenPalette} py={py} hidePill={workspaceOpen} />

      <main id="main">
        <Hero
          getAnalyser={getAnalyser}
          playing={heroPlaying}
          activeRun={activeRun}
          hasPlayed={hasPlayed}
          busy={busy}
          onHear={onHear}
          onLearn={onLearn}
          onOpenWorkspace={openWorkspace}
          onFile={importFile}
        />
        <What busy={busy} onListen={onListen} />
        <Who />
        <How />
        <Launch stories={HUNT_CARDS} onOpen={openWorkspace} onFile={importFile} onPick={onPickStory} />
        <Keys />
        <Faq />
      </main>

      <SiteFooter />
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} actions={paletteActions} />

      <WorkspaceShell
        open={workspaceOpen}
        onOpenChange={(next) => (next ? openWorkspace() : closeWorkspace())}
        onCloseFocus={focusOpener}
        toolbar={
          <>
            <div className="mode-group" role="group" aria-label="Listening modes">
              <button type="button" id="eyes-free-toggle" className="btn btn-mode" aria-pressed={eyesFree} onClick={toggleEyesFree}>
                Eyes-Free Challenge Mode (B)
              </button>
              <button type="button" id="speech-toggle" className="btn btn-mode" aria-pressed={speechOn} onClick={toggleSpeech}>
                {speechOn ? 'Speech: On (S)' : 'Speech: Off, Earcons Only (S)'}
              </button>
              <button type="button" id="mute-toggle" className="btn btn-mode" aria-pressed={muteAll} onClick={toggleMute}>
                Mute All Audio (M)
              </button>
            </div>
            <PyodideStatusPill state={py.state} detail={py.detail} progressPct={py.progressPct} />
          </>
        }
      >
        <div className="ws-col ws-left">
          <section className="panel hunt-panel" aria-label="Trace controls">
            <ul className="hunt-cards">
              {HUNT_CARDS.map((c) => (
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
                  {PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                  {importName && <option value="import">{`Imported: ${importName}`}</option>}
                </select>
              </div>
              <div className="field">
                <label htmlFor="language-select">Language</label>
                <select id="language-select" value={language} disabled={isProfile} onChange={(e) => setLanguage(e.target.value as ViewLanguage)}>
                  {isProfileKind(language) && <option value={language}>{PROFILE_LABEL[language]}</option>}
                  <option value="javascript">JavaScript</option>
                  <option value="typescript">TypeScript</option>
                  <option value="python" disabled={py.state === 'offline'}>
                    {py.state === 'offline' ? 'Python (offline)' : 'Python'}
                  </option>
                </select>
              </div>
              <p className="hunt-brief" id="hunt-brief" data-testid="hunt-brief">
                {hunt?.brief ?? (isProfile ? 'Imported data is read-only. Run parses it again; the tree and sonar show where the samples or frames pile up.' : 'Edit the code, then run a trace.')}
              </p>
            </div>
            <div className="transport">
              <button
                type="button"
                id="run-button"
                className="btn btn-primary"
                title="Run trace (Ctrl+Enter)"
                aria-keyshortcuts="Control+Enter"
                onClick={() => void onRun()}
                disabled={busy}
              >
                {busy ? 'Tracing…' : 'Run trace'}
              </button>
              <button type="button" id="play-button" className="btn" onClick={() => void onPlay()} disabled={!shown || playing}>
                Play sound
              </button>
              <button type="button" id="stop-button" className="btn" onClick={stop} disabled={!playing}>
                Stop
              </button>
              <BugfixDrawer analysis={analysis} />
            </div>
          </section>

          <Accordion.Root type="single" collapsible className="legend">
            <Accordion.Item value="legend">
              <Accordion.Header>
                <Accordion.Trigger className="legend-trigger">
                  What am I looking at?
                  <Plus size={22} aria-hidden="true" />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content>
                <dl className="legend-body">
                  <div>
                    <dt>Source code</dt>
                    <dd>The program that ran. An amber bar follows the line being played. A red hatched bar marks the culprit.</dd>
                  </div>
                  <div>
                    <dt>Radial sonar</dt>
                    <dd>Each ring is one level of nesting. The spectrum around the edge is the live sound. Amber means a hotspot.</dd>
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
              </Accordion.Content>
            </Accordion.Item>
          </Accordion.Root>

          <ProfileDropzone onText={onImportText} onReject={onImportReject} error={importError} status={importStatus} />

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
            {...(isProfileKind(language) ? { note: importNote(language) } : {})}
          >
            {eyesFree && <EyesFreeCurtain onReveal={toggleEyesFree} />}
          </CodeEditorPane>
        </div>

        <div className="ws-col ws-right">
          <div className="ws-viz">
            <section className="panel sonar-panel" aria-labelledby="sonar-heading">
              <h3 id="sonar-heading">Radial sonar</h3>
              <div className="sonar-stage">
                <VisualSonarCanvas
                  analyser={engine.analyser}
                  maxDepth={analysis?.maxDepth ?? 1}
                  activeDepth={activeNode?.depth ?? null}
                  activeNodeId={activeId}
                  activeIsHotspot={activeNode?.isHotspot ?? false}
                  label={sonarLabel}
                />
              </div>
              <dl className="readout" data-testid="active-frame">
                <div>
                  <dt>Frame</dt>
                  <dd>{activeNode ? activeNode.name : 'none'}</dd>
                </div>
                <div>
                  <dt>Depth</dt>
                  <dd>{activeNode ? activeNode.depth : '-'}</dd>
                </div>
                <div>
                  <dt>Loop ticks</dt>
                  <dd>{activeNode ? activeNode.loopTicks : '-'}</dd>
                </div>
                <div>
                  <dt>State</dt>
                  <dd>{activeNode ? (activeNode.limitExceeded ? 'Halted' : activeNode.exception !== null ? 'Fault' : activeNode.isHotspot ? 'Hotspot' : 'Healthy') : '-'}</dd>
                </div>
              </dl>
            </section>

            <section className="panel" aria-labelledby="flame-heading">
              <h3 id="flame-heading">Flame view</h3>
              {analysis ? (
                <FlameRadar roots={analysis.rootNodes} activeId={activeId} onSelect={(id) => onActiveChange(id, 'pointer')} />
              ) : (
                <p className="muted">The flame view appears here after you run a trace.</p>
              )}
            </section>
          </div>

          <DiffCompareBar
            diff={diff}
            label={diffLabel}
            activeRun={activeRun}
            busy={busy}
            canComparePrevious={previousRun !== null}
            onCompare={() => void onCompare()}
            onComparePrevious={() => void onComparePrevious()}
          />

          <section className="panel" aria-labelledby="results-heading">
            <h3 id="results-heading">Trace results</h3>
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
              <p id="trace-tree" className="muted" tabIndex={-1}>
                The call tree appears here after you run a trace.
              </p>
            )}
          </section>

          <LiveTranscript announcement={announcement} entries={entries} />
        </div>
      </WorkspaceShell>
    </>
  );
}
