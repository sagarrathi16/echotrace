---
name: echotrace-sonar
description: Implement and audit anomaly-first mono-safe WebAudio DSP synthesis, Before/After A/B audio diffs, AnalyserNode Radial Echolocation Sonar canvas, FlameRadar, and beat-synced source/treegrid playback cursors. Use when working on sonifier.ts, diff.ts, or apps/web audio/visual components.
---

# EchoTrace Sonar & Diff Workflow

Follow this workflow when implementing `packages/core/src/{sonifier,diff}.ts` or `apps/web/src/audio/` and `VisualSonarCanvas` / `FlameRadar` / `DiffCompareBar`:

1. **Anomaly-First Audio Math (`sonifier.ts`):**
   - Enforce `baseFrequencyHz(b) > baseFrequencyHz(a)` for all depths `1 <= a < b <= 128`, staying `< 6000 Hz` (`PBT-02`).
   - Healthy shallow frames (`!isHotspot && !exception && !limitExceeded && depth <= 2`): `timbre = 'sine'`, `pulseCount = 1`, `gain <= 0.12`.
   - Hotspots (`loopTicks >= 8` or N+1 sibling amplification): modulate to `'sawtooth'` burst, scale `pulseCount` and `pulseRateHz` monotonically (`<= 18 Hz`), keep simultaneous voices `<= 3` (`PBT-03`).
   - Errors / `TraceLimitExceeded`: synthesize a distinct descending discordant halt chime.

2. **Mono-Safe Mixing & Live `AnalyserNode` Routing:**
   - Route every voice through a real WebAudio master chain: additive `StereoPannerNode` clamped to `[-0.45, +0.45]`, `2400 Hz` lowpass filter, `DynamicsCompressorNode`, `AnalyserNode`, and `ctx.destination`.
   - Drive `VisualSonarCanvas` directly from `AnalyserNode.getByteFrequencyData()` / waveform frames—never animate fake CSS keyframes detached from audio telemetry.
   - Respect `@media (prefers-reduced-motion: reduce)`: zero high-frequency strobing (`> 3 Hz`), switch radar to smooth calm contours.

3. **Before/After A/B Audio Diff & Synchronized Playback Cursor (`REQ-03.4`, `REQ-03.5`):**
   - `diffTraces(runA, runB)` must report exact `stepDelta`, `hotspotDelta`, `depthDelta`, `haltDelta`, and schedule `Run A -> 300 ms silence gap -> Run B` cleanly over 1-channel mono laptop speakers.
   - Include `line` (source line `>= 1` or `null`) and `nodeId` on every `SonificationCue` so playback highlights the active source line, active `VisualSonarCanvas` ring/sector, and active `role="treegrid"` row in lockstep within `<= 32 ms` (`PBT-09`).

4. **Verification:**
   - Cross-check cue schedules using `trace-sonifier.sonify_hotspots` and `trace-sonifier.compare_traces`, then run `npm run test:pbt` and `npm run verify:kiro`.
