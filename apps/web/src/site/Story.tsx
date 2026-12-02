import { Bot, Ear, FileJson, Gauge, Play } from 'lucide-react';
import { useInView } from 'motion/react';
import { memo, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { goTo } from './Nav';
import { Reveal, Spot, WaveArt, WaveEdge } from './ui';

/* ------------------------------------------------------------------ what it does */

interface WhatProps {
  busy: boolean;
  /** Runs one of the bundled programs for real and plays it. */
  onListen: (presetId: string) => void;
}

function WhatView({ busy, onListen }: WhatProps) {
  return (
    <section id="what" className="band band-light" aria-labelledby="what-title">
      <WaveEdge />
      <div className="wrap">
        <div className="what-intro">
          <Reveal>
            <h2 id="what-title">A mechanic can hear an engine knock before opening the hood.</h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p>
              Programs make a kind of noise too. EchoTrace runs your code, watches every step it takes, and plays it back as sound. Healthy code hums softly.
              Wasted work buzzes. A crash gets a stop chime. You hear the problem first, then see exactly where it is.
            </p>
          </Reveal>
        </div>

        <div className="sound-grid">
          <Spot className="tile">
            <div>
              <h3>Healthy code hums</h3>
              <p>A quiet, steady tone, never loud. If you hear only this, the program is doing its job.</p>
              <p className="tile-see">
                <b>On screen:</b> calm rings on the radar.
              </p>
            </div>
            <WaveArt kind="hum" />
            <div className="tile-foot">
              <button type="button" className="btn" disabled={busy} onClick={() => onListen('hunt1-b')}>
                <Play size={18} aria-hidden="true" />
                Hear healthy code
              </button>
            </div>
          </Spot>

          <Spot className="tile">
            <div>
              <h3>Wasted work buzzes</h3>
              <p>Repeating the same lookup again and again turns the tone into a rough, fast stutter. Programmers call this an N+1 slowdown.</p>
              <p className="tile-see">
                <b>On screen:</b> an amber pulse on the exact line.
              </p>
            </div>
            <WaveArt kind="buzz" />
            <div className="tile-foot">
              <button type="button" className="btn" disabled={busy} onClick={() => onListen('hunt1-a')}>
                <Play size={18} aria-hidden="true" />
                Hear the slowdown
              </button>
            </div>
          </Spot>

          <Spot className="tile">
            <div>
              <h3>Deeper calls climb in pitch</h3>
              <p>Each time one piece of code calls another, the note rises a step. A long chain sounds like a staircase going up.</p>
              <p className="tile-see">
                <b>On screen:</b> one ring for every level.
              </p>
            </div>
            <WaveArt kind="climb" />
            <div className="tile-foot">
              <button type="button" className="btn" disabled={busy} onClick={() => onListen('deep-calls')}>
                <Play size={18} aria-hidden="true" />
                Hear the climb
              </button>
            </div>
          </Spot>

          <Spot className="tile">
            <div>
              <h3>A runaway program gets a stop chime</h3>
              <p>If code never finishes, EchoTrace stops it safely after 5,000 steps and plays a falling chime, so your browser never freezes.</p>
              <p className="tile-see">
                <b>On screen:</b> a red ring locks onto the problem.
              </p>
            </div>
            <WaveArt kind="stop" />
            <div className="tile-foot">
              <button type="button" className="btn" disabled={busy} onClick={() => onListen('stress-loop')}>
                <Play size={18} aria-hidden="true" />
                Hear it stop
              </button>
            </div>
          </Spot>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ who it is for */

const AUDIENCE = [
  {
    icon: Ear,
    title: 'Blind and low-vision developers',
    text: 'Flame graphs and profilers are pictures. EchoTrace gives you the same answer as sound, and as a call tree you walk with the arrow keys. Captions arrive politely, a moment after you stop, so a screen reader is never flooded.',
  },
  {
    icon: Gauge,
    title: 'Anyone who wants to catch slow code early',
    text: 'Hear a slowdown before you read a single line. Drop in a real Chrome or Node performance file, or a failing test log, and land on the slowest function in seconds.',
  },
  {
    icon: Bot,
    title: 'Teams that build with Kiro',
    text: 'Turn what you hear into a ready-to-run Kiro bugfix spec. Or let Kiro call the same engine through its five-tool MCP server and confirm the fix really removed the problem.',
  },
] as const;

function WhoView() {
  return (
    <section id="who" className="band" aria-labelledby="who-title">
      <WaveEdge />
      <div className="wrap">
        <div className="section-head">
          <Reveal>
            <h2 id="who-title">Made first for developers who cannot read a chart.</h2>
          </Reveal>
          <Reveal delay={0.08}>
            <p>Most performance tools show you a picture and stop there. EchoTrace says it out loud, then lets you walk it with the keyboard.</p>
          </Reveal>
        </div>
        <ul className="aud-list">
          {AUDIENCE.map((a, i) => (
            <li key={a.title}>
              <Reveal delay={i * 0.06}>
                <Spot className="aud-row">
                  <div className="aud-title">
                    <a.icon size={34} strokeWidth={1.6} aria-hidden="true" />
                    <h3>{a.title}</h3>
                  </div>
                  <p>{a.text}</p>
                </Spot>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ how it works */

const STEPS = [
  {
    title: 'Pick a bug, or bring your own',
    text: 'Start with one of three ready-made stories, type your own code, or drop in a performance file from Chrome or Node.',
  },
  {
    title: 'Press Run, then listen',
    text: 'The code runs safely inside your browser. EchoTrace plays what happened and draws it live on the radar.',
  },
  {
    title: 'Walk the tree, then fix it',
    text: 'Use the arrow keys to land on the culprit. Export a plan that Kiro can turn into the fix.',
  },
] as const;

function StepVisual({ index, onActive }: { index: number; onActive: (i: number) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.55 });
  useEffect(() => {
    if (inView) onActive(index);
  }, [inView, index, onActive]);

  return (
    <div ref={ref} className="how-visual" aria-hidden="true">
      {index === 0 && (
        <div className="mini">
          <div className="mini-chip" data-on="true">
            <FileJson size={22} />
            The slow shopping cart
          </div>
          <div className="mini-chip">
            <FileJson size={22} />
            The runaway loop
          </div>
          <div className="mini-chip">
            <FileJson size={22} />
            A real slow-down file
          </div>
          <div className="mini-drop">Or drop a .cpuprofile or a failing test log here.</div>
        </div>
      )}
      {index === 1 && (
        <div className="mini">
          <div className="mini-bars">
            {[40, 62, 35, 88, 52, 100, 46, 78, 30, 94, 58, 72, 38, 84, 50, 66].map((h, n) => (
              <i key={n} data-hot={h > 80} style={{ '--h': `${h}%`, '--n': n } as CSSProperties} />
            ))}
          </div>
          <div className="mini-play">
            <span className="dot">
              <Play size={20} fill="currentColor" />
            </span>
            Playing: the slow cart lookup
          </div>
        </div>
      )}
      {index === 2 && (
        <div className="mini">
          <div className="mini-row">
            <span>main</span>
            <span>0</span>
            <span>OK</span>
          </div>
          <div className="mini-row" data-hot="true">
            <span>priceCart</span>
            <span>6</span>
            <span>Hotspot</span>
          </div>
          <div className="mini-row">
            <span>findProduct</span>
            <span>1</span>
            <span>OK</span>
          </div>
          <div className="mini-md">
            <b>## Current Behavior (Defect)</b>
            <br />
            priceCart repeats a lookup 6 times.
            <br />
            <b>## Expected Behavior (Correct)</b>
            <br />
            One lookup per item.
            <br />
            <b>## Unchanged Behavior</b>
            <br />
            Totals SHALL CONTINUE TO match.
          </div>
        </div>
      )}
    </div>
  );
}

function HowView() {
  const [active, setActive] = useState(0);
  return (
    <section id="how" className="band band-light" aria-labelledby="how-title">
      <WaveEdge />
      <div className="wrap how-grid">
        <div className="how-side">
          <Reveal>
            <h2 id="how-title">Three steps. Nothing to install.</h2>
          </Reveal>
          <ol className="how-steps">
            {STEPS.map((s, i) => (
              <li key={s.title} className="how-step" aria-current={active === i ? 'step' : undefined}>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
          <div>
            <button type="button" className="btn btn-primary btn-big" onClick={() => goTo('try')}>
              Try it now
            </button>
          </div>
        </div>
        <div className="how-visuals">
          {STEPS.map((s, i) => (
            <StepVisual key={s.title} index={i} onActive={setActive} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* Static sections: memoised so playback cursor updates in the demo never re-render them. */
export const What = memo(WhatView);
export const Who = memo(WhoView);
export const How = memo(HowView);
