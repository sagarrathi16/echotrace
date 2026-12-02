---
inclusion: fileMatch
fileMatchPattern:
  - "apps/web/src/**/*"
  - "packages/core/src/**/*"
---

# WAI-ARIA Treegrid, Eyes-Free Mode & Anomaly-First Audio Rules

- Trace tables MUST use semantic `role="treegrid"` (`aria-label`) with `role="row"`, `role="gridcell"`, `aria-level >= 1`, `aria-expanded` (parent rows only), `aria-setsize`, `aria-posinset` (`1 <= aria-posinset <= aria-setsize`), and `aria-activedescendant` or roving `tabindex`.
- Support complete mouse-free keyboard traversal: `ArrowUp`, `ArrowDown`, `ArrowLeft`, `ArrowRight`, `Alt+ArrowUp` (jump parent), `Alt+ArrowDown` (jump next hotspot/sibling), `Home`, `End`, `Enter`, `Space`, and `B` (toggle **Eyes-Free Challenge Mode** curtain without breaking keyboard focus or `axe-core` contrast `>= 4.5:1`).
- Use `aria-live="polite"` strictly with `>= 180 ms` debouncing; forbid unthrottled per-step `aria-live="assertive"` floods. Always call `window.speechSynthesis?.cancel()` before speaking a new summary, and keep spoken output opt-in: speech starts Off (Earcons Only) and `S` toggles Speech On/Off so EchoTrace never talks over NVDA or VoiceOver; `Mute All Audio` (`M`) silences audio and speech together.
- Enforce **anomaly-first audio**: healthy shallow frames (`!isHotspot && !exception && !limitExceeded && depth <= 2`) stay soft (`sine`, `gain <= 0.12`, `pulseCount === 1`), while depth climbs, N+1 sawtooth pulse bursts, and discordant halt chimes cut cleanly through mono speakers. Keep `StereoPannerNode` strictly additive (`[-0.45, +0.45]`), route through a real `AnalyserNode` (`VisualSonarCanvas` Radial Echolocation Radar) and `2400 Hz` lowpass filter, cap oscillator polyphony at `<= 3` at runtime in `webaudio-engine.ts` (`planVoices` + `VoiceLedger`), keep the `AnalyserNode` after the master gain so Mute All flattens the radar, and honor `@media (prefers-reduced-motion: reduce)` (`0` flashes `> 3 Hz`).
