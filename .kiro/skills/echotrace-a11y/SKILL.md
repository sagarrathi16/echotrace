---
name: echotrace-a11y
description: Implement and verify semantic WAI-ARIA role="treegrid" trace navigation, Eyes-Free Challenge Mode (B), debounced aria-live="polite" announcements, speechSynthesis hygiene, and zero-violation @axe-core/playwright E2E checks. Use when modifying TraceTreeGrid, EyesFreeCurtain, LiveTranscript, aria-validator.ts, or tests/e2e.
---

# EchoTrace Accessibility & Treegrid Workflow

Follow this workflow when implementing `packages/core/src/aria-validator.ts`, `apps/web/src/components/{TraceTreeGrid,EyesFreeCurtain,LiveTranscript,BugfixDrawer}.tsx`, or `tests/e2e/`:

1. **WAI-ARIA `role="treegrid"` Contract (`REQ-04.1`, `PBT-05`):**
   - Render `role="treegrid"` with an explicit `aria-label`, semantic `role="row"` entries, and `role="gridcell"` columns (`Function`, `Steps`, `Loop Ticks`, `Line`, `Status`).
   - Every row must satisfy `aria-level >= 1`, `1 <= aria-posinset <= aria-setsize`, parent-only `aria-expanded`, and coherent roving `tabindex` or `aria-activedescendant`.
   - Support complete mouse-free navigation: `ArrowUp`, `ArrowDown`, `ArrowLeft` (collapse/parent), `ArrowRight` (expand/child), `Alt+ArrowUp` (jump parent), `Alt+ArrowDown` (jump next hotspot or sibling), `Home`, `End`, `Enter`, `Space`.

2. **Eyes-Free Challenge Mode (`B`) & Speech Hygiene (`REQ-04.2`, `REQ-04.3`):**
   - Pressing `B` (except when typing inside an input/editor unless Alt/control/button triggered—always provide both keyboard shortcut `B` outside text inputs AND an accessible toggle button!) toggles `EyesFreeCurtain`: visually veils code lines (`>= 4.5:1` contrast) while keeping `role="treegrid"`, Radial Sonar, `aria-live="polite"`, and playback cursor controls live and keyboard-focusable.
   - Reveal reveals and scrolls directly to the culprit line with quantitative step/loop metrics.
   - Debounce `aria-live="polite"` announcements (`>= 180 ms`), forbid `aria-live="assertive"` floods (`PBT-06`), call `window.speechSynthesis?.cancel()` before any new utterance, and honor `S` (`Mute Speech / Earcons Only`) and `M` (`Mute All Audio`).

3. **Verification:**
   - Validate generated rows using `trace-sonifier.check_aria_invariants` and run `@axe-core/playwright` across 5 app states: (1) initial landing, (2) active trace with hotspot, (3) Eyes-Free Challenge Mode `B`, (4) `TraceLimitExceeded` state, and (5) `S`/`M` muted state—requiring `0` critical or serious violations.
