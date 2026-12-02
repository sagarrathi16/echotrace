import { useEffect, useRef, useState } from 'react';

interface Props {
  analyser: AnalyserNode | null;
  maxDepth: number;
  activeDepth: number | null;
  activeNodeId: string | null;
  activeIsHotspot: boolean;
  label: string;
}

const SIZE = 420;
/** Spectrum-bar colour. The e2e tests count pixels of exactly this colour, so keep it distinct from the ring colours. */
export const SPECTRUM = '#b8ffe0';
const BG = '#07061a';

function hashAngle(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 360) * (Math.PI / 180);
}

/**
 * Radial Echolocation Radar. Waveform and spectrum come straight from the live
 * AnalyserNode; rings are call depths and the lit ring/sector is the active
 * cue. Under prefers-reduced-motion it redraws stepped bars at 4 Hz (no sweep).
 */
export function VisualSonarCanvas({ analyser, maxDepth, activeDepth, activeNodeId, activeIsHotspot, label }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const live = useRef({ analyser, maxDepth, activeDepth, activeNodeId, activeIsHotspot });
  live.current = { analyser, maxDepth, activeDepth, activeNodeId, activeIsHotspot };
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent): void => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const wave = new Uint8Array(1024);
    const freq = new Uint8Array(512);
    let raf = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    const draw = (time: number): void => {
      const s = live.current;
      const cx = SIZE / 2;
      const R = SIZE / 2 - 8;
      g.fillStyle = BG;
      g.fillRect(0, 0, SIZE, SIZE);

      const rings = Math.max(3, Math.min(12, s.maxDepth + 1));
      for (let d = 1; d <= rings; d++) {
        const r = (d / rings) * R;
        const active = s.activeDepth !== null && Math.min(s.activeDepth, rings) === d;
        g.beginPath();
        g.arc(cx, cx, r, 0, Math.PI * 2);
        g.lineWidth = active ? 4 : 1;
        g.strokeStyle = active ? (s.activeIsHotspot ? '#ff8a3d' : '#9aa8ff') : '#3a3670';
        g.stroke();
      }

      if (s.activeNodeId) {
        const a = hashAngle(s.activeNodeId);
        g.beginPath();
        g.moveTo(cx, cx);
        g.arc(cx, cx, R, a - 0.28, a + 0.28);
        g.closePath();
        g.fillStyle = s.activeIsHotspot ? 'rgba(255,138,61,0.42)' : 'rgba(154,168,255,0.3)';
        g.fill();
      }

      const node = s.analyser;
      if (node) {
        node.getByteTimeDomainData(wave);
        node.getByteFrequencyData(freq);
      } else {
        wave.fill(128);
        freq.fill(0);
      }

      // Spectrum: radial bars (stepped when reduced motion).
      const bars = 48;
      for (let i = 0; i < bars; i++) {
        const bin = Math.floor((i / bars) * 160);
        const v = (freq[bin] ?? 0) / 255;
        const len = (reducedStep(v)) * R * 0.28;
        const ang = (i / bars) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx + Math.cos(ang) * (R - len), cx + Math.sin(ang) * (R - len));
        g.lineTo(cx + Math.cos(ang) * R, cx + Math.sin(ang) * R);
        g.lineWidth = 3;
        g.strokeStyle = SPECTRUM;
        g.stroke();
      }

      // Waveform ring.
      const baseR = s.activeDepth !== null ? (Math.min(s.activeDepth, rings) / rings) * R : R * 0.3;
      g.beginPath();
      for (let i = 0; i <= 256; i++) {
        const idx = Math.floor((i / 256) * 1023);
        const amp = ((wave[idx] ?? 128) - 128) / 128;
        const ang = (i / 256) * Math.PI * 2;
        const rr = Math.max(2, baseR + amp * R * 0.35);
        const x = cx + Math.cos(ang) * rr;
        const y = cx + Math.sin(ang) * rr;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.closePath();
      g.lineWidth = 2;
      g.strokeStyle = '#ffffff';
      g.stroke();

      if (!reduced) {
        const sweep = ((time / 2400) % 1) * Math.PI * 2;
        g.beginPath();
        g.moveTo(cx, cx);
        g.lineTo(cx + Math.cos(sweep) * R, cx + Math.sin(sweep) * R);
        g.lineWidth = 1;
        g.strokeStyle = 'rgba(154,168,255,0.5)';
        g.stroke();
      }
    };

    const reducedStep = (v: number): number => (reduced ? Math.round(v * 4) / 4 : v);

    if (reduced) {
      draw(0);
      interval = setInterval(() => draw(0), 250);
    } else {
      const loop = (time: number): void => {
        draw(time);
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }
    return () => {
      cancelAnimationFrame(raf);
      if (interval) clearInterval(interval);
    };
  }, [reduced]);

  return (
    <canvas
      ref={canvasRef}
      className="sonar"
      width={SIZE}
      height={SIZE}
      role="img"
      aria-label={label}
      data-testid="sonar-canvas"
    />
  );
}
