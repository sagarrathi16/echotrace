import { ArrowDown, Ear, Keyboard, PanelsTopLeft, ShieldCheck, Volume2 } from 'lucide-react';
import { memo, useEffect, useRef } from 'react';
import { UploadButton } from './UploadButton';
import { Magnetic } from './ui';

interface Props {
  /** The live analyser of the audio engine (null until something has played). */
  getAnalyser: () => AnalyserNode | null;
  playing: boolean;
  /** Which half of the before/after run is sounding. */
  activeRun: 'A' | 'B' | null;
  hasPlayed: boolean;
  busy: boolean;
  onHear: () => void;
  onLearn: () => void;
  onOpenWorkspace: () => void;
  onFile: (file: File) => void;
}

const SIZE = 640;
const RINGS = 4;

/** Decorative blips on the hero radar: one amber hotspot among healthy functions. */
const BLIPS = [
  { deg: -62, r: 0.78, name: 'main', hot: false },
  { deg: 24, r: 0.52, name: 'loadCart', hot: false },
  { deg: 118, r: 0.7, name: 'render', hot: false },
  { deg: 196, r: 0.46, name: 'format', hot: false },
  { deg: -40, r: 0.55, name: 'priceCart', hot: true },
] as const;

/**
 * First screen. The headline is a variable-width typeface whose width follows the real audio level (`--amp`),
 * and the canvas beside it is a sonar that pings while idle and follows the analyser while something plays.
 * One animation loop drives both; it stops when the hero is off screen, and reduced motion draws one still frame.
 */
function HeroView({ getAnalyser, playing, activeRun, hasPlayed, busy, onHear, onLearn, onOpenWorkspace, onFile }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ playing, activeRun, getAnalyser });
  live.current = { playing, activeRun, getAnalyser };

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!root || !canvas || !g) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const wave = new Uint8Array(1024);
    let amp = 0;
    let phase = 0.12;
    let sweep = reduce ? 2.4 : 0.6;
    let last = 0;
    let raf = 0;
    let visible = true;

    const draw = (now: number): void => {
      const s = live.current;
      const dt = last === 0 ? 16 : Math.min(64, now - last);
      last = now;

      // Loudness of whatever is playing, smoothed so the headline breathes instead of flickering.
      let target = 0;
      const analyser = s.getAnalyser();
      if (analyser && s.playing) {
        analyser.getByteTimeDomainData(wave);
        let sum = 0;
        for (let i = 0; i < wave.length; i++) {
          const v = ((wave[i] ?? 128) - 128) / 128;
          sum += v * v;
        }
        target = Math.min(1, Math.sqrt(sum / wave.length) * 9);
      }
      amp += (target - amp) * 0.22;
      if (amp < 0.004) amp = 0;
      root.style.setProperty('--amp', amp.toFixed(3));

      phase = (phase + (dt / 4200) * (1 + amp * 2.2)) % 1;
      sweep = (sweep + (dt / 5600) * Math.PI * 2 * (1 + amp * 1.6)) % (Math.PI * 2);
      const colour = s.activeRun === 'A' ? '255,138,61' : '154,168,255';
      const c = SIZE / 2;
      const R = SIZE / 2 - 6;
      g.clearRect(0, 0, SIZE, SIZE);

      // fixed range rings and crosshair
      g.lineWidth = 1.5;
      g.strokeStyle = 'rgba(154,168,255,0.3)';
      for (let i = 1; i <= 3; i++) {
        g.beginPath();
        g.arc(c, c, (R / 3) * i, 0, Math.PI * 2);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(c - R, c);
      g.lineTo(c + R, c);
      g.moveTo(c, c - R);
      g.lineTo(c, c + R);
      g.strokeStyle = 'rgba(154,168,255,0.12)';
      g.stroke();

      // the sweeping beam: a fading wedge behind a bright line
      const wedge = 1.1;
      if (typeof g.createConicGradient === 'function') {
        const grad = g.createConicGradient(sweep - wedge, c, c);
        const f = wedge / (Math.PI * 2);
        grad.addColorStop(0, `rgba(${colour},0)`);
        grad.addColorStop(f, `rgba(${colour},0.34)`);
        grad.addColorStop(Math.min(1, f + 0.002), `rgba(${colour},0)`);
        grad.addColorStop(1, `rgba(${colour},0)`);
        g.fillStyle = grad;
        g.beginPath();
        g.arc(c, c, R, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.moveTo(c, c);
      g.lineTo(c + Math.cos(sweep) * R, c + Math.sin(sweep) * R);
      g.lineWidth = 2;
      g.strokeStyle = `rgba(${colour},0.85)`;
      g.stroke();

      // expanding pings from the source
      for (let i = 0; i < RINGS; i++) {
        const p = (phase + i / RINGS) % 1;
        g.beginPath();
        g.arc(c, c, p * R, 0, Math.PI * 2);
        g.lineWidth = 2 + amp * 5 * (1 - p);
        g.strokeStyle = `rgba(${colour},${(Math.pow(1 - p, 1.6) * 0.75).toFixed(3)})`;
        g.stroke();
      }

      // blips: each is a function in a program. They light up as the beam passes; the amber one is the hotspot.
      g.font = '600 21px "JetBrains Mono Variable", ui-monospace, monospace';
      g.textBaseline = 'middle';
      for (const b of BLIPS) {
        const a = (b.deg * Math.PI) / 180;
        const x = c + Math.cos(a) * R * b.r;
        const y = c + Math.sin(a) * R * b.r;
        const behind = (((sweep - a) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const glow = behind < 1.5 ? 1 - behind / 1.5 : 0;
        const tint = b.hot ? '255,138,61' : '154,168,255';
        g.beginPath();
        g.arc(x, y, (b.hot ? 9 : 5) + glow * 7 + (b.hot ? Math.sin(phase * Math.PI * 2) * 2 : 0), 0, Math.PI * 2);
        g.fillStyle = `rgba(${tint},${(0.45 + glow * 0.55).toFixed(2)})`;
        g.fill();
        if (b.hot || glow > 0.25) {
          g.fillStyle = b.hot ? 'rgb(255,168,110)' : `rgba(220,226,255,${(glow).toFixed(2)})`;
          g.textAlign = x > c ? 'left' : 'right';
          g.fillText(b.name, x + (x > c ? 18 : -18), y);
        }
      }

      // the live waveform, bent into a ring
      if (analyser && s.playing) {
        g.beginPath();
        const base = R * 0.22;
        for (let i = 0; i <= 192; i++) {
          const v = (((wave[Math.floor((i / 192) * 1023)] ?? 128) - 128) / 128) * R * 0.3;
          const a = (i / 192) * Math.PI * 2;
          const x = c + Math.cos(a) * (base + v);
          const y = c + Math.sin(a) * (base + v);
          if (i === 0) g.moveTo(x, y);
          else g.lineTo(x, y);
        }
        g.closePath();
        g.lineWidth = 3;
        g.strokeStyle = '#ffffff';
        g.stroke();
      }

      // the source
      g.beginPath();
      g.arc(c, c, 9 + amp * 10, 0, Math.PI * 2);
      g.fillStyle = `rgb(${colour})`;
      g.fill();
    };
    const html = document.documentElement;
    const covered = (): boolean => html.hasAttribute('data-ws-open');
    const loop = (now: number): void => {
      if (covered()) {
        raf = 0; // the full-window workspace is open: nothing here is seen, so stop drawing
        return;
      }
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    if (reduce) {
      draw(0);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      const nowVisible = entry?.isIntersecting ?? true;
      if (nowVisible && !visible) {
        last = 0;
        raf = requestAnimationFrame(loop);
      } else if (!nowVisible) {
        cancelAnimationFrame(raf);
      }
      visible = nowVisible;
    });
    observer.observe(root);
    raf = requestAnimationFrame(loop);
    const uncovered = new MutationObserver(() => {
      if (!covered() && visible && raf === 0) {
        last = 0;
        raf = requestAnimationFrame(loop);
      }
    });
    uncovered.observe(html, { attributes: true, attributeFilter: ['data-ws-open'] });
    return () => {
      uncovered.disconnect();
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const caption = busy && !playing
    ? 'Getting the program ready…'
    : activeRun === 'A'
      ? (
        <>
          <strong>The slow version.</strong> Hear the buzzing stutter? That is wasted work, repeated over and over.
        </>
      )
      : activeRun === 'B'
        ? (
          <>
            <strong>The fixed version.</strong> The same job, calm and quiet.
          </>
        )
        : hasPlayed
          ? 'That was a real run in your browser, not a recording. Scroll down to try one yourself.'
          : 'Press the button, turn your sound on, and listen. The rings react to the sound too.';

  return (
    <section ref={rootRef} className="hero" aria-labelledby="page-title">
      <div className="wrap hero-grid">
        <div>
          <h1 id="page-title">
            <span className="hero-name">EchoTrace: Acoustic Code Sonar</span>{' '}
            <span className="hero-title">
              <span className="line" style={{ '--i': 0 } as React.CSSProperties}>
                Hear what
              </span>{' '}
              <span className="line" style={{ '--i': 1 } as React.CSSProperties}>
                your code
              </span>{' '}
              <span className="line" style={{ '--i': 2 } as React.CSSProperties}>
                is doing.
              </span>
            </span>
          </h1>
          <p className="hero-lede">
            When a program is slow or stuck, it leaves a trail. EchoTrace turns that trail into sound and a live radar, so you can find the problem by ear in
            seconds, even if you cannot see the screen.
          </p>
          <div className="hero-cta">
            <Magnetic>
              <button type="button" id="hear-button" className="btn btn-primary btn-big" onClick={onHear} disabled={busy}>
                <Volume2 size={22} aria-hidden="true" />
                Hear a bug, then its fix
              </button>
            </Magnetic>
            <button type="button" id="open-workspace-hero" className="btn btn-big" onClick={onOpenWorkspace}>
              <PanelsTopLeft size={20} aria-hidden="true" />
              Open the workspace
            </button>
            <UploadButton testId="hero-file-input" className="btn btn-big" onFile={onFile} />
            <button type="button" className="btn btn-quiet btn-big" onClick={onLearn}>
              <ArrowDown size={20} aria-hidden="true" />
              See how it works
            </button>
          </div>
          <ul className="hero-facts">
            <li>
              <ShieldCheck size={20} aria-hidden="true" />
              Runs in your browser. Nothing is uploaded.
            </li>
            <li>
              <Ear size={20} aria-hidden="true" />
              Made for blind and low-vision developers first.
            </li>
            <li>
              <Keyboard size={20} aria-hidden="true" />
              Every control works from the keyboard.
            </li>
          </ul>
        </div>
        <div className="hero-pulse">
          <canvas ref={canvasRef} width={SIZE} height={SIZE} aria-hidden="true" data-testid="hero-pulse" />
          <p className="hero-caption">{caption}</p>
        </div>
      </div>
    </section>
  );
}

export const Hero = memo(HeroView);
