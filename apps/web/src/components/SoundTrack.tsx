import type { SonificationCue, SonificationSchedule } from '@echotrace/core';
import type { ReactNode } from 'react';
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface Props {
  /** The sounds of the run on screen (or of the A/B pair being compared). Null before the first run. */
  schedule: SonificationSchedule | null;
  /** The cue that is sounding now, or the cue of the selected frame; -1 for none. */
  activeIndex: number;
  playing: boolean;
  /** Milliseconds since playback started, on the audio clock. */
  elapsedMs: () => number;
  /** A note was clicked: select its frame. The whole cue is passed, because in an A/B track its run matters. */
  onSelect: (cue: SonificationCue) => void;
  /** The readout of the frame that is sounding or selected, shown beside the title. */
  readout: ReactNode;
}

/** viewBox height. Time runs along x in milliseconds, pitch up the y axis. */
const VB_H = 100;
const NOTE_H = 12;
/** Narrowest note on screen, in pixels, so a 45 ms pluck in a 17 s run is still visible and clickable. */
const MIN_NOTE_PX = 3;
/** Half of the 300 ms silence between Run A and Run B (DIFF_GAP_MS in @echotrace/core). */
const HALF_GAP_MS = 150;

type Kind = 'calm' | 'deep' | 'hot' | 'halt';

function kindOf(cue: SonificationCue): Kind {
  if (cue.isHaltChime) return 'halt';
  if (cue.timbre === 'sawtooth') return 'hot';
  return cue.timbre === 'triangle' ? 'deep' : 'calm';
}

const isBurst = (cue: SonificationCue): boolean => cue.timbre === 'sawtooth' && !cue.isHaltChime && cue.pulseCount > 1 && cue.pulseRateHz > 0;

/** How long a cue really sounds: a hotspot's pulse train can outlast its nominal duration. */
function extentMs(cue: SonificationCue): number {
  return isBurst(cue) ? Math.max(cue.durationMs, (cue.pulseCount * 1000) / cue.pulseRateHz) : cue.durationMs;
}

/** Log-frequency scale for one schedule, padded so a small range (three call depths) still spreads over the roll. */
function pitchScale(cues: readonly SonificationCue[]): (hz: number) => number {
  let lo = Number.POSITIVE_INFINITY;
  let hi = 0;
  for (const c of cues) {
    lo = Math.min(lo, c.baseFrequencyHz, c.endFrequencyHz);
    hi = Math.max(hi, c.baseFrequencyHz, c.endFrequencyHz);
  }
  if (!Number.isFinite(lo) || hi <= 0) return () => VB_H / 2;
  let a = Math.log2(lo);
  let b = Math.log2(hi);
  const minSpan = Math.log2(1.6);
  if (b - a < minSpan) {
    const mid = (a + b) / 2;
    a = mid - minSpan / 2;
    b = mid + minSpan / 2;
  }
  const top = 12;
  const bottom = VB_H - 12 - NOTE_H;
  return (hz: number) => bottom - ((Math.log2(Math.max(1, hz)) - a) / (b - a)) * (bottom - top);
}

const fmt = (ms: number): string => {
  const s = Math.max(0, ms) / 1000;
  const m = Math.floor(s / 60);
  return `${m}:${(s - m * 60).toFixed(1).padStart(4, '0')}`;
};

interface NotesProps {
  schedule: SonificationSchedule;
  minMs: number;
  onSelect: (cue: SonificationCue) => void;
}

/** Every cue, drawn once per schedule (and per width). Playback only moves the playhead and never redraws these. */
const Notes = memo(function Notes({ schedule, minMs, onSelect }: NotesProps) {
  const y = useMemo(() => pitchScale(schedule.cues), [schedule]);
  return (
    <>
      {schedule.cues.map((cue, i) => {
        const kind = kindOf(cue);
        const x = cue.offsetMs;
        const w = Math.max(extentMs(cue), minMs);
        const select = (): void => onSelect(cue);
        // A hover tooltip for mouse users. The drawing is aria-hidden, so it adds nothing to the accessibility tree.
        const tip = <title>{cue.run ? `Run ${cue.run}. ${cue.caption}` : cue.caption}</title>;
        if (kind === 'halt') {
          return (
            <g key={i} className="note note-halt" onClick={select}>
              {tip}
              <rect x={x} y={0} width={w} height={VB_H} className="note-band" />
              <line x1={x} y1={y(cue.baseFrequencyHz) + NOTE_H / 2} x2={x + w} y2={y(cue.endFrequencyHz) + NOTE_H / 2} />
            </g>
          );
        }
        if (isBurst(cue)) {
          // The same pulse train scheduleCues plays: one short sawtooth burst per pulse.
          const interval = 1000 / cue.pulseRateHz;
          const pulse = Math.max(Math.min(60, interval * 0.7), minMs);
          const top = y(cue.baseFrequencyHz);
          return (
            <g key={i} className="note note-hot" onClick={select}>
              {tip}
              <rect x={x} y={Math.max(0, top - 8)} width={w} height={NOTE_H + 16} className="note-band" />
              {Array.from({ length: cue.pulseCount }, (_, p) => (
                <rect key={p} x={x + p * interval} y={top} width={pulse} height={NOTE_H} />
              ))}
            </g>
          );
        }
        return (
          <rect key={i} className={`note note-${kind}`} x={x} y={y(cue.baseFrequencyHz)} width={w} height={NOTE_H} onClick={select}>
            {tip}
          </rect>
        );
      })}
    </>
  );
});

function describe(schedule: SonificationSchedule): string {
  const hot = schedule.cues.filter((c) => c.timbre === 'sawtooth' && !c.isHaltChime).length;
  const halt = schedule.cues.some((c) => c.isHaltChime);
  const ab = schedule.cues.some((c) => c.run === 'B');
  const parts = [`${schedule.cues.length} sounds over ${(schedule.totalDurationMs / 1000).toFixed(1)} seconds`];
  if (ab) parts.push('Run A, a short pause, then Run B');
  parts.push(hot === 0 ? 'no hotspot bursts' : `${hot} hotspot ${hot === 1 ? 'burst' : 'bursts'}`);
  if (halt) parts.push('ending in a halt chime');
  return `Sound track: ${parts.join(', ')}.`;
}

/**
 * The run as a track: every sound EchoTrace plays, left to right in time and low to high in pitch, with a playhead that
 * follows the audio clock. Healthy calls are small blue notes, an N+1 is a dense amber burst, a halt is a falling red
 * line. It shows what the sound says, for people who cannot hear it and for anyone watching muted.
 *
 * For assistive technology the drawing is one image whose label says what it shows; the call tree is the operable view.
 */
export function SoundTrack({ schedule, activeIndex, playing, elapsedMs, onSelect, readout }: Props) {
  const rollRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const clockRef = useRef<HTMLSpanElement>(null);
  const [width, setWidth] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent): void => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useLayoutEffect(() => {
    const el = rollRef.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(Math.round(entry?.contentRect.width ?? el.clientWidth)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const total = schedule?.totalDurationMs ?? 0;
  const minMs = width > 0 && total > 0 ? (total * MIN_NOTE_PX) / width : 0;
  const active = schedule && activeIndex >= 0 ? schedule.cues[activeIndex] : undefined;
  const runB = schedule?.cues.find((c) => c.run === 'B')?.offsetMs ?? null;
  const animate = playing && !reduced && total > 0;

  // The clock text is written here, not rendered, because the playhead loop below writes it every frame while sound plays.
  useEffect(() => {
    const clock = clockRef.current;
    if (!clock || animate) return;
    if (!schedule) clock.textContent = '0:00.0';
    else if (playing && active) clock.textContent = `${fmt(active.offsetMs)} / ${fmt(total)}`;
    else clock.textContent = fmt(total);
  }, [schedule, playing, animate, active, total]);

  // While sound plays the playhead follows the audio clock: one transform and one text node change per frame.
  // With reduced motion it steps from cue to cue instead (see the inline transform below).
  useEffect(() => {
    const head = headRef.current;
    const clock = clockRef.current;
    if (!head || !clock || !animate || width <= 0) return;
    let raf = 0;
    const tick = (): void => {
      const t = Math.min(total, Math.max(0, elapsedMs()));
      head.style.transform = `translateX(${(t / total) * width}px)`;
      clock.textContent = `${fmt(t)} / ${fmt(total)}`;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [animate, total, width, elapsedMs]);

  const steppedX = active && total > 0 ? (active.offsetMs / total) * width : 0;

  return (
    <section className="ws-track" aria-labelledby="track-heading">
      <div className="track-bar">
        <h3 id="track-heading">Sound track</h3>
        {readout}
        <span className="track-clock" ref={clockRef} aria-hidden="true" />
      </div>
      <div ref={rollRef} className="track-roll" role="img" aria-label={schedule ? describe(schedule) : 'Sound track: empty until you run a trace.'}>
        {schedule && total > 0 ? (
          <>
            <svg className="track-svg" viewBox={`0 0 ${total} ${VB_H}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
              {runB !== null && <line className="track-split" x1={runB - HALF_GAP_MS} y1={0} x2={runB - HALF_GAP_MS} y2={VB_H} />}
              <Notes schedule={schedule} minMs={minMs} onSelect={onSelect} />
              {active && <rect className="note-active" x={active.offsetMs} y={3} width={Math.max(extentMs(active), minMs)} height={VB_H - 6} />}
            </svg>
            {runB !== null && (
              <div className="track-runs" aria-hidden="true">
                <span style={{ left: 0 }}>Run A</span>
                <span style={{ left: `${(runB / total) * 100}%` }}>Run B</span>
              </div>
            )}
            {playing && <div ref={headRef} className="track-playhead" style={reduced ? { transform: `translateX(${steppedX}px)` } : undefined} aria-hidden="true" />}
          </>
        ) : (
          <p className="track-empty">Run a trace and every sound it makes is drawn here. When it plays, a line follows the sound.</p>
        )}
      </div>
    </section>
  );
}
