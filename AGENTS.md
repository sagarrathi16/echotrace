# EchoTrace: Acoustic Code Sonar — Kiro Working Agreement (`AGENTS.md`)

You are building **EchoTrace: Acoustic Code Sonar** inside the standalone repository `<repo-root>` (`echotrace/`) for Kiroween (`Fri Dec 4, 2:00 PM PT / 22:00 UTC` deadline). Keep every feature aligned with `.kiro/steering/*.md` and `.kiro/specs/echotrace/{requirements,design,tasks}.md`.

## Non-Negotiable Architecture & Safety Invariants

1. **Single Runtime Unit (`$0/mo`):** Ship 1 static Vite + React + TypeScript + Web Workers SPA (`apps/web/dist`) plus workspace packages `@echotrace/core` (`packages/core`) and `@echotrace/mcp` (`packages/mcp`). Zero backend API servers, zero external LLM API keys, zero `eval()`/`new Function()` on `window`.
2. **Single Deterministic Core (`@echotrace/core`):** Zero-DOM, zero-Node exports (`types`, `instrumentor`, `importers`, `analyzer`, `diff`, `sonifier`, `bugfix-spec`, `aria-validator`, `presets`). Both `apps/web` Workers and `packages/mcp` must execute real `@echotrace/core` logic—never stub trace analysis, never use `time.sleep` or static canned trace JSON.
3. **Hard Execution Limits & Sandbox:**
   - Editable code limit: `maxSourceBytes = 131072` (128 KiB); `maxSteps = 5000`; `timeoutMs = 2500`.
   - Profile/stack-log limit: `maxProfileBytes = 5242880` (5 MiB); `maxTreeNodes = 5000`; strict `JSON.parse()` only.
   - JS Worker shadows `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`; Pyodide Worker poisons `urllib`, `http`, `socket`, `js`, `pyodide_js`; main thread enforces a 2500 ms `Worker.terminate()` + clean Worker respawn watchdog.
   - Note: Treat `offline-fallback` ONLY as explicit offline fallback (`--offline-fallback` / `ECHOTRACE_OFFLINE_FALLBACK=1`) or explicit 90-minute Pyodide Wave 0 timebox fallback to JS/`.cpuprofile`/stack-log pipelines—never silently fake live Worker runs.
4. **Anomaly-First Mono-Safe Audio + Visual Parity:**
   - Healthy shallow frames (`!isHotspot && !exception && !limitExceeded && depth <= 2`): `timbre = 'sine'`, `gain <= 0.12`, `pulseCount = 1`.
   - Depth escalation: strict monotonic pentatonic pitch (`baseFrequencyHz(b) > baseFrequencyHz(a)` for `b > a`, `< 6000 Hz`).
   - N+1 / loop hotspot (`loopTicks >= 8` or sibling amplification): `sawtooth` pulse burst scaling monotonically up to `18 Hz` pulse rate, capped at `<= 3` simultaneous voices, routed through `2400 Hz` lowpass + additive `StereoPannerNode` (`[-0.45, +0.45]`) + live `AnalyserNode` Radial Echolocation Radar (`VisualSonarCanvas`) + synchronized line/row cursor (`REQ-03.5`).
5. **WAI-ARIA & Eyes-Free Accessibility:**
   - Semantic `role="treegrid"` (`aria-level >= 1`, `1 <= aria-posinset <= ariaSetSize`, full keyboard navigation `Arrow*`, `Alt+Arrow*`, `Home`, `End`, `Enter`, `Space`), Eyes-Free Challenge Mode (`B`), `S` (Earcons Only), `M` (Mute All), `aria-live="polite"` debounced `>= 180 ms`, `speechSynthesis?.cancel()` before speaking, zero critical/serious `@axe-core/playwright` violations, `@media (prefers-reduced-motion: reduce)` safe.

## Kiro Orchestration Rules

- **Workflow order:** Always prove Wave 0 (`FALSIFY-00`..`FALSIFY-04`) end-to-end before UI polish, then execute `Wave 1 -> Wave 2 -> Wave 3 -> Wave 4` in `.kiro/specs/echotrace/tasks.md`.
- **Use workspace skills & MCP:** Invoke `/echotrace-profiler`, `/echotrace-sonar`, `/echotrace-a11y`, or the `trace-sonifier` MCP tools (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`) instead of ad-hoc scripts.
- **Verification gates:** Keep `npm run verify:kiro` passing at every checkpoint (`PostFileSave`, `PreTaskExec`, `Stop`), and record concrete session dates, caught defects, PBT counterexamples, and MCP tool checks in `docs/KIRO_EVIDENCE.md`.
- **Clean-room & repo hygiene:** Never commit or create legacy stubs, never ignore `.kiro/`, `agents/`, `.kiro/agents/`, `.kiro/skills/`, or `app.json` in `.gitignore`, and keep `LICENSE` (MIT) at repo root.
