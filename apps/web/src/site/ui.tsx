import { animate, motion, useInView, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import type { CSSProperties, ElementType, PointerEvent, ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

/**
 * Moves into place on scroll. It animates position only, never opacity, so text contrast is always measurable
 * (and `MotionConfig reducedMotion="user"` turns the movement off).
 */
export function Reveal({ children, delay = 0, y = 34, className }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ y }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.8, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/** A soft glow that follows the pointer across a surface (the glow itself is drawn by `.spot::after`). */
export function Spot({ as: Tag = 'div', className = '', children, style }: { as?: ElementType; className?: string; children: ReactNode; style?: CSSProperties }) {
  const onMove = (e: PointerEvent<HTMLElement>): void => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <Tag className={`spot ${className}`.trim()} onPointerMove={onMove} style={style}>
      {children}
    </Tag>
  );
}

/** Drifts toward the pointer and springs back. Does nothing for reduced motion. */
export function Magnetic({ children, strength = 0.28 }: { children: ReactNode; strength?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 16, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 220, damping: 16, mass: 0.4 });
  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy, display: 'inline-block' }}
      onPointerMove={(e) => {
        if (reduce || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up once when scrolled into view. A screen reader gets the final number, not the counting. */
export function Ticker({ to, suffix = '', duration = 1.6 }: { to: number; suffix?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.7 });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setValue(to);
      return;
    }
    const controls = animate(0, to, { duration, ease: [0.16, 1, 0.3, 1], onUpdate: setValue });
    return () => controls.stop();
  }, [inView, reduce, to, duration]);
  const fmt = (n: number): string => Math.round(n).toLocaleString('en-US');
  return (
    <span ref={ref}>
      <span aria-hidden="true">
        {fmt(value)}
        {suffix && <span className="unit">{suffix}</span>}
      </span>
      <span className="visually-hidden">
        {fmt(to)}
        {suffix}
      </span>
    </span>
  );
}

/** A ribbon of short facts. The repeated copy is hidden from assistive technology; hover pauses it. */
export function Marquee({ items, label }: { items: ReadonlyArray<{ icon: ReactNode; text: string }>; label: string }) {
  const list = (hidden: boolean) => (
    <ul className="marquee-list" aria-hidden={hidden || undefined}>
      {items.map((it) => (
        <li key={it.text}>
          {it.icon}
          {it.text}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee" role="group" aria-label={label}>
      <div className="marquee-inner">
        {list(false)}
        {list(true)}
      </div>
    </div>
  );
}

/** Builds one repeating wave as an SVG path (2 periods wide, so translating by half loops seamlessly). */
function wavePath(kind: 'edge' | 'hum' | 'buzz' | 'climb' | 'stop', width: number, height: number): string {
  const mid = height / 2;
  const pts: string[] = [];
  const steps = kind === 'buzz' ? 160 : 220;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0..1 across both periods
    const phase = t * Math.PI * 4; // two full periods
    let v = 0;
    if (kind === 'edge') v = Math.sin(phase) * 0.5 + Math.sin(phase * 3 + 1) * 0.28; // whole-number multiples, so both halves match
    else if (kind === 'hum') v = Math.sin(phase) * 0.7;
    else if (kind === 'buzz') {
      const saw = ((t * 2 * 24) % 1) * 2 - 1; // sawtooth, 24 teeth over both periods
      v = saw * 0.8;
    } else if (kind === 'climb') {
      const stair = Math.floor(((t * 2) % 1) * 7) / 6; // 7-step staircase per period
      v = (stair - 0.5) * 1.5;
    } else v = Math.sin(phase * 5) * Math.exp(-(((t * 2) % 1) * 3)) * 0.9; // decaying chime per period
    const x = (t * width).toFixed(1);
    const y = (mid - v * (height * 0.46)).toFixed(1);
    pts.push(`${i === 0 ? 'M' : 'L'}${x},${y}`);
  }
  return pts.join(' ');
}

/** Section edge: a drifting sine that takes the colour of the band below it (via `color: var(--bg)` in CSS). */
export function WaveEdge() {
  const d = useMemo(() => `${wavePath('edge', 2880, 100)} L2880,100 L0,100 Z`, []);
  return (
    <div className="wave" aria-hidden="true">
      <svg viewBox="0 0 2880 100" preserveAspectRatio="none">
        <path d={d} />
      </svg>
    </div>
  );
}

/** Illustration of a sound's shape. Decorative: the words beside it carry the meaning. */
export function WaveArt({ kind }: { kind: 'hum' | 'buzz' | 'climb' | 'stop' }) {
  const d = useMemo(() => wavePath(kind, 800, 84), [kind]);
  return (
    <div className="wave-art" aria-hidden="true">
      <svg className={`wave-${kind}`} viewBox="0 0 800 84" preserveAspectRatio="none">
        <path d={d} />
      </svg>
    </div>
  );
}
