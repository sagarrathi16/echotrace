# Product Requirements Document — EchoTrace: Acoustic Code Sonar

- **Event / Edition:** Kiroween Hackathon 2026 (`https://kiroween2026.devpost.com/`), Oct 30 – Dec 4, 2026 (2:00 PM PST / Dec 5, 3:30 AM IST)
- **Product:** **EchoTrace: Acoustic Code Sonar** (`C7` Final Primary — *v2 Top-3 Competitive Upgrade*; Backup: `C4. RuleSpine` / `C11. CryptGraph`)
- **Workspace & Repo:** Standalone `echotrace/` *(clean workspace, 100% purged of billing stubs and Python 2 shims; fresh public GitHub repo created inside Oct 30 – Dec 4, 2026 with MIT license visible in GitHub About)*
- **Target Tracks:** **Frankenstein ($5,000)** + stackable **Best Kiro Crew App ($1,000)** + **Best Demo Bonus ($1,000)** + **Overall Top-3 ($10,000–$30,000)** engineering swing *(plus Blog Post 2,000 Kiro credits & Social Blitz 3-month Kiro Pro+)*
- **Plain-English One-Liner:** Stitches live JS/TS & Python execution tracers, real `.cpuprofile` / stack-trace parsers, an anomaly-first WebAudio echolocation radar, and a keyboard-first WAI-ARIA `role="treegrid"` with 1-click Kiro `bugfix.md` export so developers can *hear* N+1 loops, recursion spikes, and fixes in 4 seconds before reading a line of code.
- **Status:** Approved (`v2` Top-3 Competitive Spec — locks `RT-01`–`RT-06` + `TOP3-01`–`TOP3-05`)
- **Owner:** `@c7-prd-author`
- **Last Updated:** `2026-11-26`

---

## 1. Executive Summary & Top-3 Clichés Avoided

**EchoTrace: Acoustic Code Sonar** is a 100% static, browser-native developer microscope and shared-core Kiro toolchain (`@echotrace/core`) that stitches three genuinely incompatible engineering disciplines—**deterministic AST/bytecode/profile execution analysis**, **anomaly-first mono-safe WebAudio echolocation**, and a **semantic WAI-ARIA `role="treegrid"` explorer with closed-loop Kiro `bugfix.md` export**—into one cohesive dark-room debugging instrument.

Standard profilers (`DevTools` flamegraphs, `Py-Spy`) and linear stack logs assume constant visual scanning. Worse, naive audio prototypes emit constant harsh synthesizer beeps on every stack frame, drowning listeners in noise and failing sighted judges in a `<3:00` video. EchoTrace v2 upgrades the core concept around five Top-3 competitive breakthroughs (`TOP3-01`–`TOP3-05`):

1. **Anomaly-First Musical Sonar & Before/After Audio Diff (`TOP3-01`, `FR-006`, `FR-013`):** Healthy shallow calls stay whisper-quiet (soft muffled sine/marimba pulse) so zero ear fatigue occurs. **Anomalies sing out unmistakably:** recursion depth climbs along a warm harmonic pentatonic riser, N+1/hot-loop amplification triggers an accelerating lowpass-filtered sawtooth stutter, and exceptions / `TraceLimitExceeded` halts trigger a descending discordant chime. A **Before vs. After Audio Diff (`Compare Run A vs. Run B`)** lets anyone *hear* a bug vanish in `<3` seconds.
2. **Real-World Artifact Ingestion Beyond the 20-Line Paste-Box (`TOP3-02`, `FR-001`, `FR-002`, `FR-014`):** Alongside the instant `<100ms` JS/TS Acorn AST Worker and background-warmed Pyodide `sys.settrace` Worker (bounded by `maxSteps: 5000` / `timeoutMs: 2500` + `Worker.terminate()`), EchoTrace natively ingests **drag-and-dropped V8/Node `.cpuprofile` / Chrome Trace JSON files** and **real Node/Python/Vitest/Pytest stack-trace failure logs** into the exact same `role="treegrid"` + sonar pipeline (`0` server uploads).
3. **Radial Echolocation Sonar + "Eyes-Free / Blindfold Challenge" Mode (`TOP3-03`, `FR-007`, `FR-015`):** Replaces generic waveform strips with a live `AnalyserNode`-driven **Radial Echolocation Radar** (`>= 4.5:1` WCAG AA contrast, `@media (prefers-reduced-motion: reduce)` calm mode) synchronized to `role="treegrid"` keyboard traversal (`Arrow*`, `Alt+Arrow*`, `Home/End`, `Enter/Space`) and debounced `aria-live="polite"` captions (`>= 180 ms`, `speechSynthesis.cancel()`). Pressing **`B`** toggles **Eyes-Free Challenge Mode**, veiling the code panel so any developer or judge can locate an N+1 hotspot by ear in 3–4 keystrokes and lift the veil to reveal the culprit line.
4. **Closed-Loop Kiro Bugfix Spec Emitter & 5-Tool `trace-sonifier` MCP (`TOP3-04`, `FR-010`–`FR-012`, `FR-016`):** Shared `@echotrace/core` powers both the static SPA AND `.kiro/settings/mcp.json` (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`), `.kiro/powers/echotrace/`, Kiro Crew (`app.json` + `agents/{trace-profiler,audio-composer,aria-navigator}.json` with explicit `"resources"`), EARS `.kiro/specs/echotrace/` + IDE PBT, and zero-credit `v1` hooks (`PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `{"decision":"block"}`) + `npm run verify:kiro`. Clicking **Export Kiro `bugfix.md`** turns any live or dropped anomaly into a valid 3-block Kiro Bugfix Spec so Kiro fixes the bug and `compare_traces` verifies the resolved audio profile.
5. **6-Second Blindfold Demo Hook (`TOP3-05`):** Opens the `<3:00` (`2:35`) mono-verified video directly in Eyes-Free Mode (*"Don't look—listen for 4 seconds: Run A vs. Run B"*), hooking every technical and UX judge inside `0:00–0:20`.

### Top-3 Kiroween Clichés Explicitly Rejected
1. **Cliché #1 — Toy Single-File Code Translator:** Zero reuse of legacy billing stubs, Python 2 shims, hardcoded `ast_server`, or `else: passed += 1` fallbacks. EchoTrace ships from standalone `echotrace/` and a brand-new public GitHub repo.
2. **Cliché #2 — Spooky AI Chatbot / Tarot / Horror Wrapper:** Zero LLM horror-roast chat wrappers or external API keys (`$0/mo` deterministic analysis and WebAudio DSP).
3. **Cliché #3 — Inaccessible Glow-Box Costume & Reskin CRUD:** High-contrast dark-room sonar aesthetic (`>= 4.5:1`), `0` strobing flashes `> 3 Hz`, `0` critical/serious `@axe-core/playwright` violations, and genuine non-visual keyboard accessibility.

---

## 2. Event Context, Track Strategy & Rubric Traceability

Kiroween 2026 (`https://kiroween2026.devpost.com/`) evaluates entries across **five equally weighted pillars (20% / 10 pts each, 50 pts total)** plus hard compliance gates (`Oct 30 – Dec 4, 2026 2:00 PM PST` / `Dec 5, 3:30 AM IST`, brand-new public GitHub repo, root OSI `LICENSE`, root `/.kiro/` never `.gitignore`d, `<= 3:00` video, and `$0/mo` live public URL through **Jan 29, 2027**). Under the official prize stacking rule, EchoTrace targets **Frankenstein ($5,000)** and **Overall Top-3 ($10,000–$30,000)** plus stackable **Best Kiro Crew App ($1,000)**, **Best Demo Bonus ($1,000)**, **Blog Post (2,000 Kiro credits)**, and **Social Blitz (3-mo Kiro Pro+)**.

| Criterion / Weight | Observable Product Proof Artifact | Requirement IDs | `< 3:00` Demo Video Beat (`150–165s` Target) |
|---|---|---|---|
| **Potential Impact** *(20%)* | Serves blind/low-vision devs AND every engineer debugging real `.cpuprofile` traces, stack logs, or live Python/JS N+1 loops; Before/After audio diff; keyboard-only `role="treegrid"` + Eyes-Free Mode (`B`) gated by `axe-core`. | `FR-001`, `FR-002`, `FR-005`, `FR-008`, `FR-009`, `FR-013`–`FR-015` | **0:20–0:55:** Drop/run real N+1 code & `.cpuprofile`, navigate in Eyes-Free Mode (`Alt+ArrowDown`) to the exact hotspot in 4 keystrokes, lift veil (`B`), edit `12 -> 4` live. |
| **Technological Implementation** *(20%)* | Shared `@echotrace/core` powering SPA + 5-tool `trace-sonifier` MCP (`.kiro/settings/mcp.json`, including `compare_traces` & `export_bugfix_spec`), `.kiro/powers/echotrace/`, Kiro Crew (`app.json` + 3 agents with `"resources"`), EARS PBT, and `v1` `PostFileSave`/`PreTaskExec`/`Stop` hooks + `npm run verify:kiro`. | `FR-001`–`FR-004`, `FR-010`–`FR-012`, `FR-016`, `NFR-004`, `NFR-007` | **0:55–1:40:** Export `bugfix.md` from detected N+1 hotspot -> Kiro Crew verifies & fixes via `trace-sonifier` MCP -> `PreTaskExec`/`Stop` blocks intentional regression -> `verify:kiro` passes. |
| **Design** *(20%)* | Cohesive Acoustic Sonar Cockpit: `AnalyserNode`-driven Radial Echolocation Radar + Call-Stack Flame-Radar + `role="treegrid"` + Before/After Diff bar + Eyes-Free Blindfold Curtain (`B`) + live `aria-live` transcript; `0` `axe-core` critical/serious violations. | `FR-006`–`FR-009`, `FR-013`, `FR-015`, `NFR-003`, `NFR-005` | **0:00–0:20 & 1:40–2:15:** Radial sonar ripples smoothly in dark-room obsidian/cyan/amber/crimson; Before/After audio diff + Python `sys.settrace` circuit breaker halt (`TraceLimitExceeded`). |
| **Innovation / Idea** *(20%)* | Unprecedented synthesis across live JS AST + Python `sys.settrace` + V8 `.cpuprofile`/stack-log parsers -> anomaly-first mono-safe WebAudio sonar -> WAI-ARIA `treegrid` -> Kiro `bugfix.md` closed-loop repair. | `FR-001`–`FR-007`, `FR-010`, `FR-013`–`FR-016` | **0:00–0:55 & 1:40–2:15:** Eyes-closed Run A vs Run B audio challenge + real `.cpuprofile` traversal + live Python infinite-recursion circuit breaker. |
| **Presentation** *(20%)* | `150–165s` narrated video (`<= 180s` cap) exported and verified in **mono laptop audio**; opens on 6s Eyes-Free Run A vs Run B audio hook (`0:00–0:20`); closes on resolved audio proof, MIT repo (`/.kiro/`, `app.json`), and `$0/mo` live URL. | `NFR-001`–`NFR-003`, `NFR-006` | **2:15–2:35:** Hear the Kiro-fixed Run B resolve cleanly, confirm clean repo (`/.kiro/`, `LICENSE`, `app.json`), and show live static HTTPS URL. |

---

## 3. Target User, Pain & Failed Workaround (With Evidence)

- **Primary Users:**
  1. **Blind, Low-Vision, and Screen-Reader-Dependent Developers** navigating call stacks, asynchronous recursion, and N+1 loop regressions using NVDA, JAWS, or VoiceOver.
  2. **Backend / Full-Stack Engineers** drowning in massive 5MB V8 `.cpuprofile` flamegraphs, CI failure logs, and hidden N+1 query loops.
  3. **Kiro IDE / CLI Developers & Accessibility Maintainers** turning detected execution bottlenecks into Kiro `bugfix.md` specs and enforcing ARIA `treegrid` + bounded-execution invariants.
- **Concrete Pain & Evidence (`ideation/red-team-report.md`, `ideation/idea-longlist.md`):**
  - Standard debuggers and `chrome-devtools` flamegraphs are **100% visual**: recursion depth and N+1 loop repetition density are buried in horizontal pixel bars or multi-megabyte JSON profiles.
  - Screen readers and terminal logs collapse stack traces into **linear walls of flat text** (`"entering frame 42... entering frame 43..."`).
  - **Why Existing Workarounds Fail:** Visual flamegraphs offer zero non-visual structural traversal; naive Web Speech wrappers flood `aria-live="assertive"` queues (`RT-03`); naive audio-everything tools produce fatiguing MIDI clutter (`TOP3-01`); and browser-only snippet toys ignore real `.cpuprofile` and stack-trace artifacts (`TOP3-02`).

---

## 4. Differentiated Mechanism & Multi-Actor / HITL Loop

EchoTrace operates as a **4-actor closed-loop profiling, anomaly sonification, accessibility, and Kiro repair system** built on `@echotrace/core`:

```
┌───────────────────────────────┐  Code / .cpuprofile / Log  ┌────────────────────────────────────────────┐
│ Actor 1: Developer /          │ ─────────────────────────▶ │ Actor 2: Profilers & Real Importers        │
│          Drop-In Profile /    │                            │ (A) 0ms JS/TS Acorn AST Worker             │
│          Kiro Agent           │                            │ (B) Background Pyodide sys.settrace Worker │
│ - Live TS/Python + Diff A/B   │ ◀─ TraceLimitExceeded ──── │ (C) Pure-TS V8 .cpuprofile & Stack Parsers │
│ - Drag-drop .cpuprofile / log │    + Worker.terminate()    │     [maxSteps: 5000, timeoutMs: 2500]      │
└───────────────────────────────┘                            └─────────────────────┬──────────────────────┘
                                                                                   │ Normalized CallTree
                                                                                   ▼
┌───────────────────────────────┐  Anomaly Sonar + Diff +    ┌────────────────────────────────────────────┐
│ Actor 4: Human Navigator      │ ◀─ Radial Radar + ──────── │ Actor 3: @echotrace/core, Audio & Kiro     │
│          (Eyes-Free Mode 'B'  │    role="treegrid" +       │ - Anomaly-First Sonifier + A/B Diff Engine │
│           or Full Cockpit)    │    bugfix.md Spec          │ - Radial Echolocation Radar (AnalyserNode) │
│ - Steps Arrow* / Alt+Arrow*   │ ─────────────────────────▶ │ - trace-sonifier MCP (5 tools) + Crew +    │
│ - Exports Kiro bugfix.md      │   Verify / Patch / Replay  │   v1 Hooks (PostFileSave/PreTaskExec/Stop) │
└───────────────────────────────┘                            └────────────────────────────────────────────┘
```

1. **Actor 1 (Developer / Kiro Agent):** Runs instant live TS/JS or Python code, triggers Before/After Audio Diffs (`Run A vs. Run B`), or drops in real `.cpuprofile` / stack-trace logs.
2. **Actor 2 (Isolated Execution Workers & Deterministic Importers):** Executes untrusted JS/TS & Python inside sandboxed network/DOM-isolated Web Workers (`maxSteps: 5000`, `timeoutMs: 2500`, `Worker.terminate()` respawn), OR parses `.cpuprofile` / Chrome trace JSON / Node & Python stack logs deterministically with zero `eval()`.
3. **Actor 3 (`@echotrace/core` Analyzer, Anomaly-First DSP, Radial Radar & Kiro Gate):** Builds the deterministic call tree, isolates anomalies (quiet healthy baseline vs. accelerating N+1 sawtooth bursts, rising pentatonic depth, discordant halt chime), drives the `AnalyserNode` Radial Echolocation Radar, emits Kiro `bugfix.md` specs, and powers the 5-tool `trace-sonifier` MCP + Kiro Crew + `v1` hooks.
4. **Actor 4 (Human-in-the-Loop Navigator):** Inspects via full cockpit OR **Eyes-Free Challenge Mode (`B`)** using mouse-free `role="treegrid"` shortcuts (`Arrow*`, `Alt+Arrow*`, `Home/End`, `Enter/Space`), toggles `Mute Speech` (`S`) or `Mute All` (`M`), exports `bugfix.md`, and verifies fixes via Before/After audio diff.

---

## 5. Scope, Data & Integration Honesty Table & Explicit Non-Goals

### 5.1 Scope & Execution Mode Boundary

| Feature / Component | Priority (`MVP` / `STRETCH` / `FUTURE`) | Execution Mode (`REAL` / `OFFLINE_FALLBACK` / `FUTURE`) | Rationale |
|---|---|---|---|
| Instant `0ms` JS/TS Acorn/TS AST Instrumentor Web Worker (`enter`, `exit`, `loopTick`, `throw`, `limit`) | `MVP` | `REAL` | Guarantees `<100ms` live trace execution with zero WASM spinner (`RT-01`, `RT-04`). |
| Background-warmed Pyodide `sys.settrace` Web Worker + readiness pill (`0% -> Ready -> Offline`) | `MVP` | `REAL` (Browser WASM) / `OFFLINE_FALLBACK` (Local Node/Python runner in CLI `--offline-fallback`) | Authentic Python tracing at `$0/mo`; local `verify:kiro --offline-fallback` runs deterministic checks (`RT-01`, `RT-06`). |
| Hard circuit breaker (`maxSteps: 5000`, `timeoutMs: 2500`, `TraceLimitExceeded`, `Worker.terminate()`) | `MVP` | `REAL` | Prevents tab freeze/OOM on infinite loops and runaway recursion (`RT-01`, `NFR-004`). |
| Real V8 `.cpuprofile` / Chrome Trace JSON & Node/Python/Vitest/Pytest Stack-Trace Importers (`importers.ts`) | `MVP` | `REAL` | Parses genuine multi-megabyte profiles and logs client-side with zero `eval()` (`TOP3-02`, `FR-014`). |
| Anomaly-First Mono-Safe WebAudio Synthesizer + Before/After Diff Engine (`sonifier.ts`, `diff.ts`) | `MVP` | `REAL` (Browser WebAudio) / `OFFLINE_FALLBACK` (Deterministic `SonificationSchedule` + `TraceDiffResult` JSON in Node MCP/CLI) | Quiet healthy baseline + unmistakable anomaly signatures + instant Run A vs Run B audio diff (`TOP3-01`, `RT-02`). |
| Radial Echolocation Radar (`AnalyserNode`), Call-Stack Flame-Radar & live `aria-live` caption transcript | `MVP` | `REAL` | High-craft dark-room visual identity (`Design 20%`) + 100% mono/muted legibility (`TOP3-03`, `RT-02`). |
| Semantic WAI-ARIA `role="treegrid"` + keyboard nav + debounced `aria-live="polite"` + **Eyes-Free Challenge Mode (`B`)** | `MVP` | `REAL` | Core accessibility innovation gated by `@axe-core/playwright` (`RT-03`, `TOP3-03`, `NFR-005`). |
| 1-Click Kiro **`bugfix.md` Spec Emitter** (`bugfix-spec.ts`) + 5-tool `trace-sonifier` MCP + Power + Crew + `v1` Hooks + `verify:kiro` | `MVP` | `REAL` (Kiro IDE/CLI) / `OFFLINE_FALLBACK` (`npm run verify:kiro -- --offline-fallback`) | Closed-loop Kiro bugfix workflow + Best Kiro Crew App ($1k) (`TOP3-04`, `RT-05`). |
| Exportable `.echotrace.json` trace snapshot bundle | `STRETCH` | `REAL` | Helpful sharing artifact if core waves complete ahead of Dec 3 freeze. |
| Live remote GitHub repo cloning / server-side Docker profiler | `FUTURE` *(Excluded)* | `FUTURE` | Excluded to keep `1`-unit `$0/mo` static SPA uptime through Jan 29, 2027 (`RT-06`). |

### 5.2 Data & Integration Honesty Table (`REAL` vs `OFFLINE_FALLBACK`)

| Data Source / Integration | Status | Exact Mechanism | Disclosure / Integrity Rule |
|---|---|---|---|
| **Bundled Starter Scenarios & A/B Diff Pair** | `REAL` | Stored strictly as editable TypeScript/Python source strings and real captured V8 `.cpuprofile` JSON—all executed/parsed live by the same Workers & `importers.ts` as user uploads. | Zero pre-baked trace trees (`RT-04`, `G4`). Editing `range(12)` to `range(4)` drops step count, pulse burst, and radar spikes proportionally. |
| **JS/TS & Python Execution Telemetry** | `REAL` | Live Acorn/TS AST Worker (shadowed `fetch`/`XHR`/`WebSocket`/`importScripts`) + Pyodide `sys.settrace` Worker (poisoned `urllib`/`http`/`socket`/`js`). | Dead/commented loops emit `0` ticks; readiness pill reflects real WASM load state (`RT-01`, `RT-04`). |
| **`.cpuprofile` & Stack-Trace Ingestion** | `REAL` | Pure-TS deterministic parser (`importers.ts`) mapping V8 profile node hit counts / time deltas and stacked traceback frames into `CallTreeNode[]` (node cap `5000`, `maxProfileBytes: 5 MiB`, zero `eval()`). | Never fabricates hotspot metrics; reports exact parsed frame counts, sample weights, and line numbers (`FR-014`). |
| **WebAudio Synthesis & Radial Echolocation Radar** | `REAL` | Live `AudioContext` (`sine`/`triangle`/`sawtooth` -> `BiquadFilterNode` `2400 Hz` -> `GainNode` -> `StereoPannerNode` -> `AnalyserNode`) driving `getByteTimeDomainData()` / `getByteFrequencyData()` canvas rings. | Zero CSS-keyframe fake waveforms; muting flattens `AnalyserNode` readings visibly (`RT-02`, `G4`). |
| **Kiro `trace-sonifier` MCP (`.kiro/settings/mcp.json`)** | `REAL` | Local Node JSON-RPC 2.0 `stdio` server invoking `@echotrace/core` (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`). | Clean `initialize` + silent `notifications/initialized` handling; zero hardcoded billing/mock responses (`RT-05`, `FR-016`). |
| **Kiro Hooks, Crew, Power & CLI (`verify:kiro`)** | `REAL` / `OFFLINE_FALLBACK` | `v1` `.kiro/hooks/trace-a11y-gate.json` (`PostFileSave`, `PreTaskExec`, `Stop`), `app.json` + 3 agents, Power manifest, and `npm run verify:kiro` (`--offline-fallback`). | Web UI never fakes Kiro hook terminal output; real checks run in Kiro IDE/CLI and `npm run verify:kiro` (`RT-05`). |

### 5.3 Explicit Non-Goals
1. **No backend execution server or paid container infrastructure (`RT-06`, `NFR-001`):** `1` static Vite + React + TypeScript + Web Workers SPA (`$0/mo` through Jan 29, 2027), `0` API keys.
2. **No legacy billing stubs, Python 2 shims, or invalid 0.x `.kiro/` schemas (`G3`, `G4`).**
3. **No canned trace JSONs, regex code metrics, CSS-fake audio waveforms, or noisy unthrottled per-frame blasts (`RT-04`, `TOP3-01`).**
4. **No main-thread `eval()` / `new Function()` or unrestricted Worker network/DOM access (`RT-04`, `NFR-004`).**
5. **No stereo-only panning or unthrottled `aria-live="assertive"` floods (`RT-02`, `RT-03`).**

---

## 6. User Journeys & State Transitions

### Journey A: 6-Second Eyes-Free Challenge & Before/After Audio Diff (`0:00–0:35` Video Hook)
1. **Immediate Boot (`JS_READY_PY_WARMING`):** Page loads in `< 2.0 s`; JS/TS AST Worker is live at `0ms` while `Python Engine: Warming...` loads non-blockingly.
2. **Eyes-Free Run A vs. Run B Hook (`EYES_FREE_ACTIVE`):** Pressing **`B`** (or opening the Challenge preset) veils the source code pane. Clicking **Compare A vs. B** plays **Run A (Healthy batched code)** as a calm, even 4-beat `sine` heartbeat, pauses `300 ms`, then plays **Run B (Broken N+1 query)** where the Radial Echolocation Radar flares amber and an accelerating sawtooth stutter rings out clearly (`"Run B regression: +380% steps, 1 N+1 hotspot in fetchUserOrders"`).
3. **4-Keystroke Discovery & Veil Lift:** User presses `Alt+ArrowDown` inside `role="treegrid"` to jump directly onto `fetchUserOrders` (`48 loop ticks`), presses `Enter` to replay its hotspot burst, then presses **`B`** to lift the Blindfold Curtain—revealing the highlighted line and live proportionality when editing `12 -> 4`.

### Journey B: Real `.cpuprofile` / Stack-Log Drop-In & Kiro `bugfix.md` Closed Loop (`0:35–1:40`)
1. **Profile / Log Ingestion (`PROFILE_PARSED`):** User drags a real V8 `.cpuprofile` (or pastes a Vitest/Pytest stack trace) into EchoTrace. `@echotrace/core`'s `importers.ts` parses the call tree and hotspots in `< 100 ms`, driving the exact same Radial Sonar and `role="treegrid"`.
2. **Export Kiro `bugfix.md` (`BUGFIX_EMITTED`):** Clicking **Export Kiro `bugfix.md`** (or calling `export_bugfix_spec` via `trace-sonifier` MCP) generates a complete Kiro Bugfix Spec (`Current Behavior` / `Expected Behavior` / `SHALL CONTINUE TO`) anchored to the detected hotspot line, depth, and pulse count.
3. **Kiro Crew Fix & Audio Verification (`DIFF_RESOLVED`):** Kiro Crew (`trace-profiler`, `audio-composer`, `aria-navigator`) inspects and applies the fix, while `compare_traces` / Before-vs-After audio playback confirms the anomaly burst dropped to `0` hotspots—guarded by `v1` hooks (`PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `{"decision":"block"}`) and `npm run verify:kiro`.

### Journey C: Background Pyodide `sys.settrace` & Infinite-Loop Circuit Breaker (`1:40–2:15`)
1. **Python Ready (`PY_READY`):** User switches runtime to **Python (`sys.settrace`)** and runs `def loop(n): return loop(n+1); loop(0)` or `while True: pass`.
2. **Circuit Breaker Trip (`CIRCUIT_BROKEN`):** At `maxSteps: 5000` or `timeoutMs: 2500`, Python raises `TraceLimitExceeded` (or main thread invokes `Worker.terminate()` + respawn). Audio plays the descending discordant chime, Radial Sonar marks a calm crimson halt ring, and focus lands on `TraceLimitExceeded` (`"Halted at step 5000: TraceLimitExceeded in loop(n), depth 64"`).

---

## 7. Functional & Non-Functional Requirements

### 7.1 Functional Requirements (`FR-001`..`FR-016`)

| ID | Requirement | User / Rubric Value | Acceptance Criteria | Demo Step |
|---|---|---|---|---|
| **FR-001** | **Instant `0ms` Cold-Start JS/TS AST Instrumentor Worker & 3 Bug Hunts (`RT-01`, `RT-04`, `REQ-01.4`):** Parse and rewrite TS/JS in an isolated Web Worker via Acorn + TS type stripping (`< 100 ms`), and ship **3 instant Acoustic Bug Hunts** (`N+1 Cart Blindfold A/B`, `Python Infinite Spiral`, `Real V8 .cpuprofile`) with zero `eval()` and zero canned trees. | Eliminates WASM spinner lag (`Presentation 20%`, `G4`). | `AC-001`, `AC-002` | `0:00–0:55` |
| **FR-002** | **Background-Warmed Pyodide `sys.settrace` Web Worker (`RT-01`):** Load Pyodide asynchronously with accessible readiness pill (`Warming X% -> Ready -> Offline`), run real Python `sys.settrace`, and degrade gracefully to `Python Engine: Offline` if WASM/CDN fails or exceeds its Wave 0 timebox. | Authentic Python tracing without blocking UX (`Tech 20%`). | `AC-001`, `AC-002` | `1:40–2:15` |
| **FR-003** | **Hard Execution Circuit Breaker (`RT-01`):** Enforce `maxSteps: 5000` & `timeoutMs: 2500` in both Workers plus main-thread `Worker.terminate()` respawn and `TraceLimitExceeded` terminal frame. | Prevents tab freeze on infinite loops (`G7`, `NFR-004`). | `AC-003` | `1:40–2:15` |
| **FR-004** | **Isolated Worker Security Sandbox (`RT-04`):** Block `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts` in JS Worker and `urllib`, `http`, `socket`, `js`, `pyodide_js` in Pyodide Worker. | Safe unauthenticated public URL through Jan 29, 2027 (`G7`). | `AC-004` | `0:20–0:55` |
| **FR-005** | **Shared `@echotrace/core` Call-Tree & Hotspot Analyzer (`RT-04`, `RT-05`):** Build deterministic `CallTreeNode[]` annotated with `depth`, `selfSteps`, `totalSteps`, `loopTicks`, `isHotspot` (loop threshold + N+1 sibling amplification), and plain-English diagnostics shared across SPA, MCP, and CLI. | Single source of truth across UI and Kiro (`Tech 20%`, `G4`). | `AC-002`, `AC-010` | `0:20–1:40` |
| **FR-006** | **Anomaly-First Mono-Safe WebAudio Engine (`TOP3-01`, `RT-02`):** Route `AudioContext` through `2400 Hz` lowpass + `GainNode` + `AnalyserNode` (`<= 3` voices; additive pan only). Keep healthy shallow calls quiet (`sine`, `<= 0.12` gain); map recursion depth -> monotonic pentatonic pitch, N+1 hotspots -> sawtooth pulse density, and exceptions/halts -> descending discordant chime. | Zero ear fatigue; 100% legible over mono laptop speakers (`Design 20%`, `Presentation 20%`). | `AC-005`, `AC-017` | `0:00–0:55` |
| **FR-007** | **Radial Echolocation Radar, Beat-Synced Cursor, Flame-Radar & Transcript (`TOP3-03`, `RT-02`, `REQ-03.5`):** Render a dark-room **Radial Echolocation Radar** driven directly by `AnalyserNode`, synchronized within `<= 32 ms` across active source line, radar sector/ring, `FlameRadar`, `role="treegrid"` focus, and `aria-live` caption transcript (`prefers-reduced-motion` safe, `>= 4.5:1` contrast). | Iconic visual presence + full muted redundancy (`Design 20%`, `G4`). | `AC-006`, `AC-019` | `0:00–2:15` |
| **FR-008** | **Semantic WAI-ARIA `role="treegrid"` & Full Keyboard Traversal (`RT-03`):** Implement genuine `role="treegrid"` (`aria-level`, `aria-expanded`, `aria-setsize`, `aria-posinset`, `aria-activedescendant`) with full `Arrow*`, `Alt+Arrow*`, `Home/End`, `Enter/Space` mouse-free traversal. | Authentic screen-reader structural debugging (`Potential Impact 20%`). | `AC-007`, `AC-009` | `0:20–0:55` |
| **FR-009** | **Debounced `aria-live="polite"` Queue & Speech Controls (`RT-03`):** Debounce live summaries by `>= 180 ms`, call `speechSynthesis.cancel()` prior to speaking, and provide `Mute Speech / Earcons Only` (`S`) and `Mute All Audio` (`M`) toggles. | Prevents speech-queue flooding (`RT-03`, `Impact 20%`). | `AC-008`, `AC-009` | `0:20–0:55` |
| **FR-010** | **5-Tool `trace-sonifier` Stdio MCP at `.kiro/settings/mcp.json` (`TOP3-04`, `RT-05`):** JSON-RPC 2.0 `stdio` MCP (`initialize` metadata, `0` stdout bytes on notifications, Zod bounds) exposing `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, and `export_bugfix_spec` backed by `@echotrace/core`. | Proves deep, load-bearing Kiro MCP integration (`Tech 20%`, `G2`). | `AC-010`, `AC-020` | `0:55–1:40` |
| **FR-011** | **Kiro Power (`.kiro/powers/echotrace/`) & Kiro Crew (`app.json` + 3 Agents) (`RT-05`):** Include `agent-plugins.org` v1.0.0 Power (`plugin.json`, `SKILL.md`, `mcp.json`) AND root `app.json` + `agents/{trace-profiler,audio-composer,aria-navigator}.json` declaring explicit `"resources": ["file://.kiro/steering/**/*.md"]`. | Unlocks Best Kiro Crew App ($1k) & Power loading (`Tech 20%`). | `AC-011` | `0:55–1:40` |
| **FR-012** | **EARS Specs, Steering, v1 Blocking Hooks & `npm run verify:kiro` (`RT-05`):** EARS `.kiro/specs/echotrace/` driving IDE PBT, `.kiro/steering/*.md`, `v1` `.kiro/hooks/trace-a11y-gate.json` (`PostFileSave`, `PreTaskExec` `exit 2`, `Stop` JSON `block`), and `npm run verify:kiro` (`--offline-fallback`). | Enforces invariants across agents, manual edits, and CI (`Tech 20%`, `G2`). | `AC-012` | `0:55–1:40` |
| **FR-013** | **Before/After Audio Diff (`Compare Run A vs. Run B`) (`TOP3-01`):** Compare any two runs (auto-saved previous run vs. current edit, or broken/fixed preset pairs) inside `@echotrace/core` (`diffTraces()`), emitting sequential Run A -> `300 ms` gap -> Run B audio playback plus quantitative step/hotspot/depth delta metrics. | Delivers instant acoustic bug-vs-fix contrast in `< 4 s` (`Presentation 20%`, `Innovation 20%`). | `AC-017` | `0:00–0:20` & `2:15–2:35` |
| **FR-014** | **Real V8 `.cpuprofile` / Chrome Trace JSON & Stack-Trace Importers (`TOP3-02`):** Parse uploaded/pasted V8 `.cpuprofile` (`nodes`, `samples`, `timeDeltas`), Chrome `traceEvents` JSON (up to `5 MiB`, capped cleanly at `5000` tree frames, zero `eval()`), and Node/Python/Vitest/Pytest stack-trace failure logs into identical `TraceAnalysisResult` trees. | Bridges EchoTrace from snippets to real production profiles & CI crash logs (`Potential Impact 20%`). | `AC-018` | `0:35–0:55` |
| **FR-015** | **Eyes-Free / Blindfold Challenge Mode (`B`) (`TOP3-03`):** Provide a single-keypress (`B`) toggle that veils/blurs visual source lines while preserving high-contrast Radial Sonar cues, `role="treegrid"` focus guidance, keyboard legend, and `aria-live="polite"` transcript (`0` `axe-core` violations), letting users diagnose bugs purely by ear and reveal the exact line on unlock. | Turns accessibility into a visceral, unforgettable judge test (`Design 20%`, `Presentation 20%`). | `AC-019` | `0:00–0:35` |
| **FR-016** | **1-Click Kiro `bugfix.md` Spec Emitter (`TOP3-04`):** Generate a valid Kiro 3-block Bugfix Spec (`## Current Behavior (Defect)`, `## Expected Behavior (Correct)`, `## Unchanged Behavior (Regression Prevention)` with `SHALL CONTINUE TO`) from any detected hotspot or circuit-breaker failure via `generateBugfixSpec()` in `@echotrace/core` (and MCP `export_bugfix_spec`). | Closes the loop between acoustic diagnosis and Kiro IDE repair (`Tech 20%`, `Impact 20%`). | `AC-020` | `0:55–1:40` |

### 7.2 Non-Functional Requirements (`NFR-001`..`NFR-007`)

| ID | Requirement | Target / Threshold | Acceptance Criteria |
|---|---|---|---|
| **NFR-001** | **Zero-Cost Static Hosting & Jan 29, 2027 Uptime (`RT-06`):** `1` static Vite + React + TS + Web Workers SPA unit hosted at **`$0/mo`** (Cloudflare Pages / Vercel), `0` backend servers, `0` external API keys, alive through Jan 29, 2027. | `1` unit; `$0/mo`; `0` API keys | `AC-014` |
| **NFR-002** | **Startup & Trace Responsiveness (`RT-01`):** JS/TS AST trace `< 100 ms`; FCP `< 2.0 s`; `.cpuprofile` parse `< 200 ms` up to `5 MiB`; circuit breaker halts within `<= 2500 ms` / `<= 5000` steps. | `< 100 ms` JS trace; `< 2.0 s` FCP; `<= 2500 ms` halt | `AC-001`, `AC-003`, `AC-018` |
| **NFR-003** | **Mono-Speaker & Muted Video Legibility (`RT-02`, `TOP3-01`):** Healthy baseline stays soft (`<= 0.12` gain) while depth jumps, N+1 stutter, halt chimes, and Run A vs. Run B diffs remain 100% distinct in 1-channel mono AND under muted viewing via Radial Sonar + Flame-Radar + `aria-live` transcript. | `100%` mono & muted legibility | `AC-005`, `AC-006`, `AC-017` |
| **NFR-004** | **Execution & Parser Sandbox Isolation (`RT-04`):** Zero `eval()`/`new Function()` on `window` or inside `.cpuprofile`/stack importers (`maxSourceBytes: 131072` code, `5_242_880` profile JSON); blocked network/DOM APIs in Workers; `Worker.terminate()` recovery. | `0` main-thread `eval`; `0` outbound requests | `AC-003`, `AC-004`, `AC-018` |
| **NFR-005** | **Automated Accessibility & Keyboard Parity (`RT-03`, `TOP3-03`):** `0` critical/serious `@axe-core/playwright` violations across landing, active trace, `Eyes-Free Mode (B)`, halted, and muted states; `>= 4.5:1` contrast; `<= 3 Hz` safe motion (`prefers-reduced-motion` compliant). | `0` axe critical/serious; `100%` keyboard nav | `AC-007`–`AC-009`, `AC-019` |
| **NFR-006** | **Kiroween 2026 Compliance & Clean Repo Provenance:** Clean `echotrace/` workspace + brand-new public GitHub repo (Oct 30 – Dec 4, 2026), root MIT `LICENSE`, root `/.kiro/` committed, `README.md` 1-command boot, and `<= 180s` (`150–165s`) mono-verified video. | `0` legacy stubs; `<= 180s` video | `AC-013`, `AC-015` |
| **NFR-007** | **Clean-Room Reproducibility & `--offline-fallback`:** `npm ci && npm test && npm run verify:kiro -- --offline-fallback && npm run build` runs deterministically without cloud credentials or Kiro credit burn. | `1`-command clean-room verification | `AC-012`, `AC-014` |

---

## 8. AI / Model / Sponsor Behavior & Verification

### 8.1 Kiro Platform Integration & Exact Schemas (`research/sponsor-technology.md`)
EchoTrace executes **0 runtime LLM calls** inside the hosted SPA while making **Kiro 1.0+ / CLI V3** deeply load-bearing across specs, verification, bugfix export, and Crew execution:
- **EARS Specs + IDE PBT (`.kiro/specs/echotrace/`):** `requirements.md` (`R1`–`R6`), `design.md` (`PBT-01`–`PBT-09`), and 66-hour `tasks.md` (`Wave 0`–`Wave 4`).
- **Steering & Contract (`AGENTS.md`, `.kiro/steering/`, `.kiro/skills/`):** Root `AGENTS.md`, always-loaded `product.md`/`tech.md`/`structure.md`, `fileMatch` `aria-audio-rules.md`, and 3 slash-invokable skills (`echotrace-profiler`, `echotrace-sonar`, `echotrace-a11y`).
- **v1 Blocking Hooks (`.kiro/hooks/trace-a11y-gate.json`):** `"version": "v1"` zero-credit `node scripts/verify-kiro.mjs` triggers (`SessionStart`, `PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `exit 0` + STDOUT JSON `{"decision":"block"}`).
- **5-Tool `trace-sonifier` MCP (`.kiro/settings/mcp.json`) & Kiro Power (`.kiro/powers/echotrace/`):** JSON-RPC 2.0 `stdio` MCP (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`) + `agent-plugins.org` v1.0.0 Power.
- **Synchronized Kiro Crew (`app.json` + `agents/*.json` + `.kiro/agents/*.json`):** `trace-profiler`, `audio-composer`, and `aria-navigator`, declaring `"includeMcpJson": true`, V3 `"permissions.rules"`, and explicit steering + `skill://` resources.

### 8.2 Structured Input/Output Contracts & Untrusted Input Guards
- **`trace-sonifier` MCP Contracts:**
  - `inspect_trace` & `sonify_hotspots`: validate code (`maxSourceBytes: 131072`) OR imported profile/log payloads (`maxProfileBytes: 5242880`, capped at `5000` normalized tree nodes), enforcing `maxSteps: 5000`, `timeoutMs: 2500`.
  - `check_aria_invariants`: validates `treegrid` row geometry, `livePoliteness: 'polite'`, `debounceMs >= 180`, and `cancelsSpeech === true`.
  - `compare_traces`: accepts `before` and `after` code/analysis inputs, returning `TraceDiffResult` (`stepDeltaPct`, `hotspotDelta`, `haltedResolved`, `acousticDeltaSummary`).
  - `export_bugfix_spec`: converts a `TraceAnalysisResult` (or `{ language, source }`) into deterministic Kiro 3-block `bugfix.md` Markdown targeting the primary hotspot or limit failure.
- **JSON-RPC 2.0 Handshake Discipline:** `initialize` returns `protocolVersion`, `capabilities`, and `serverInfo`; notifications lacking `"id"` (`notifications/initialized`) emit **0 stdout bytes**; diagnostics go solely to `stderr`.

### 8.3 Quota, Latency & `--offline-fallback` Disclosure
- **Zero Runtime Quota Burn:** `0` external LLM API keys in the SPA; `0` Kiro credits in `"type": "command"` hooks.
- **Kiroween Credit Window Status:** The Devpost 4,000-credit request window closed **Tue Dec 1, 2026 12:00 PM PST** (`Wed Dec 2, 1:30 AM IST`). Operate Kiro builds credit-safely using Free/low-multiplier models (`Qwen3 Coder Next` `0.05x`, `MiniMax M2.5` `0.25x`, `Auto` `1.0x`, `Claude Sonnet 4.5` `1.3x`) while keeping all runtime execution and `v1` command hooks at `0` credits.
- **`--offline-fallback` Parity:** `npm run verify:kiro -- --offline-fallback` runs AST tracing, `.cpuprofile`/stack-trace parsing, Before/After diff invariants, `bugfix.md` validation, PBT suites, and ARIA checks locally without network access.

---

## 9. Security, Privacy & Error-Handling Posture

1. **Zero Server & Zero Data Exfiltration:** Code execution, `.cpuprofile` parsing, stack-trace parsing, and WebAudio synthesis stay 100% client-side (or local Node `stdio` MCP).
2. **Worker & Parser Isolation (`NFR-004`):** Zero `eval()`/`new Function()` on `window` or inside importers; strict `JSON.parse()` only for `.cpuprofile`; shadowed `fetch`/`XHR`/`WebSocket`/`EventSource`/`importScripts` in JS Worker and poisoned `urllib`/`http`/`socket`/`js` in Pyodide Worker; `maxSteps: 5000` + `timeoutMs: 2500` + `Worker.terminate()`.
3. **Resilient Error Handling:** Syntax errors and malformed `.cpuprofile` uploads emit structured error frames, play the descending discordant chime, and announce clearly via debounced `aria-live="polite"`; restricted networks degrade gracefully to `Python Engine: Offline (JS/TS Tracer + Profile Importer Active)`.
4. **Kiro Windows / IDE Hygiene:** Cross-platform `node` scripts in hooks; trusted workspace documented in `README.md`.

---

## 10. Acceptance Criteria Catalog (`AC-001`..`AC-020`), Risks & 4-Hour Falsifier

### 10.1 Detailed Acceptance Criteria (`AC-001`..`AC-020`)

- **`AC-001` (Dual-Runtime Cold Load & Async Warm-Up):** Incognito load executes landing JS/TS N+1 trace in `< 100 ms` (`< 2.0 s` FCP) while Pyodide warms non-blockingly (`Warming -> Ready`).
- **`AC-002` (Live Execution Proportionality — `G4` Anti-Stub):** Editing loop bound `12 -> 4` reduces recorded steps, Flame-Radar width, audio pulse bursts, and `treegrid` metrics proportionally; unexecuted loops emit `0` ticks.
- **`AC-003` (Hard Circuit Breaker & `Worker.terminate()`):** `def loop(n): return loop(n+1); loop(0)` and `while True: pass` / `while (true) {}` halt cleanly at `maxSteps <= 5000` or `timeoutMs <= 2500` with `TraceLimitExceeded`, discordant chime, and responsive UI.
- **`AC-004` (Worker Network & DOM Isolation):** `fetch`, `XHR`, `urllib`, `js.alert` inside Workers fail with `0` outbound network requests and `0` `window` mutations.
- **`AC-005` (Anomaly-First Mono-Safe Sonification):** Healthy shallow calls stay soft (`<= 0.12` gain); depth `1` vs `6` climbs cleanly in pentatonic pitch; N+1 loops shift to lowpass sawtooth bursts; halts play descending discordant chime—all verified after **1-channel mono downmix**.
- **`AC-006` (Real `AnalyserNode` Radial Radar, Flame-Radar & Transcript):** Radial Echolocation Radar reads `AnalyserNode` time/frequency data live; `Mute All` flattens output visibly; `prefers-reduced-motion` switches cleanly to calm stepped indicators.
- **`AC-007` (WAI-ARIA `role="treegrid"` & Keyboard-Only Navigation):** Semantic `treegrid` attributes pass Playwright keyboard-only navigation (`Arrow*`, `Alt+Arrow*`, `Home/End`, `Enter/Space`) with zero mouse clicks.
- **`AC-008` (`aria-live` Debounce & Speech Queue Hygiene):** `20` rapid steps in `2.0 s` emit zero `assertive` floods, call `speechSynthesis.cancel()`, debounce `>= 180 ms`, and honor `S` (`Mute Speech`) / `M` (`Mute All`).
- **`AC-009` (Automated `axe-core` Accessibility Gate):** `@axe-core/playwright` passes across landing, active trace, **Eyes-Free Mode (`B`)**, halted, and muted states with **`0` critical/serious violations**.
- **`AC-010` (`trace-sonifier` MCP JSON-RPC 2.0 Stdio Compliance):** `initialize` valid, `0` stdout bytes on `notifications/initialized`, Zod validation on all 5 tools (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`).
- **`AC-011` (Kiro Power & Kiro Crew Validation):** `.kiro/powers/echotrace/*` and root `app.json` + `agents/*.json` (with explicit `"resources": ["file://.kiro/steering/**/*.md"]`) validate cleanly.
- **`AC-012` (EARS Specs, Steering, v1 Hooks & `npm run verify:kiro`):** Valid EARS + `PBT-01`..`PBT-08`, Line-1 steering frontmatter, `v1` hooks (`PostFileSave`, `PreTaskExec`, `Stop`), and `npm run verify:kiro -- --offline-fallback` exiting `2` on broken fixtures and `0` clean.
- **`AC-013` (Workspace Hygiene):** Zero legacy billing code, Python 2 shims, or `passed += 1` fallbacks in `echotrace/`.
- **`AC-014` (Static `$0/mo` Deploy & Jan 29, 2027 Uptime):** Single static SPA (`0` servers, `0` API keys) serving HTTPS cleanly after 24h idle.
- **`AC-015` (Kiroween 2026 Compliance & `<3:00` Mono Video):** Fresh Oct 30–Dec 4 repo, MIT `LICENSE`, root `/.kiro/` committed, `README.md` 1-command boot, `<= 180s` mono-tested video.
- **`AC-016` (Day-1 4-Hour Falsifier Gate):** All four Hour-4 vertical spikes pass before full UI polish.
- **`AC-017` (Before/After Audio Diff & Delta Verification — `FR-013`):** Comparing broken Run A vs. patched Run B produces deterministic step/hotspot reduction metrics (`hotspotDelta < 0`), sequential A->`300ms`->B audio cues, and audible contrast between stutter and calm chord in mono.
- **`AC-018` (Real `.cpuprofile` & Stack-Trace Ingestion — `FR-014`):** Dropping a real V8 `.cpuprofile` (including a `>1 MB` profile) or pasting a Node/Python stack trace populates `role="treegrid"`, highlights the real top self-time/repeating hotspot in `< 200 ms`, executes `0` `eval()` calls, and handles malformed input gracefully.
- **`AC-019` (Eyes-Free Challenge Mode `B` — `FR-015`):** Pressing `B` veils source code while keeping `role="treegrid"` focus, Radial Sonar, and `aria-live` summaries fully keyboard-accessible (`0` `axe-core` errors); pressing `Alt+ArrowDown` jumps directly to the N+1 frame, and pressing `B` again restores the highlighted culprit line.
- **`AC-020` (Kiro `bugfix.md` Spec Emitter — `FR-016`):** Clicking **Export Kiro `bugfix.md`** (or calling `export_bugfix_spec` MCP) generates valid Markdown containing all three Kiro Bugfix Spec headings (`Current Behavior (Defect)`, `Expected Behavior (Correct)`, `Unchanged Behavior (Regression Prevention)` with `SHALL CONTINUE TO`) and exact observed frame/line metrics.

### 10.2 Day-1 4-Hour Falsifier (Mandatory Go / Pivot-to-Backup Trigger)

Within the **first 4 hours of implementation**, execute all four spikes below before full visual styling (**Pivot Trigger:** if any core blocker fails irredeemably inside Hour 4, pivot to `C4. RuleSpine` or `C11. CryptGraph`):
1. **Workers, Circuit Breaker & `.cpuprofile` Spike (`RT-01`, `RT-04`, `FR-014`):** Run Acorn/TS AST Worker (`<100ms`), Pyodide `sys.settrace` Worker (`while True: pass` halts cleanly `<= 2500ms` / `5000` steps with `0` outbound requests), AND `parseCpuProfile()` on a real multi-frame `.cpuprofile`.
2. **Anomaly-First Mono Audio & Before/After Diff Spike (`TOP3-01`, `RT-02`):** Verify over **1-channel mono laptop speakers** that healthy Run A (`<= 0.12` soft pulse) vs. broken Run B (N+1 sawtooth burst) vs. halt chime are cleanly distinguishable with zero harsh MIDI clutter, while `AnalyserNode` feeds the Radial Sonar canvas.
3. **ARIA `treegrid`, Eyes-Free Mode (`B`) & `axe-core` Spike (`RT-03`, `TOP3-03`):** Traverse `role="treegrid"` mouse-free (`Arrow*`, `Alt+Arrow*`), verify `20` rapid steps debounce `aria-live="polite"`, toggle `B` Eyes-Free Mode, and pass `@axe-core/playwright` (`0` critical/serious).
4. **5-Tool `trace-sonifier` MCP & `verify:kiro` Spike (`RT-05`, `FR-016`):** Verify JSON-RPC 2.0 `initialize` + silent `notifications/initialized` + `inspect_trace`/`compare_traces`/`export_bugfix_spec`, `v1` hooks, and `npm run verify:kiro -- --offline-fallback` exiting `2` on a negative fixture.

### 10.3 Top Risks, Mitigations & Resolved Decisions

| Risk / Decision | Mitigation / Resolution | Status |
|---|---|---|
| **Pyodide ~10MB cold-load breaks `0:00–0:20` hook** | Instant `0ms` JS/TS AST Worker + instant `.cpuprofile`/stack parsers drive `0:00–0:55`, while Pyodide warms asynchronously (`FR-001`, `FR-002`, `FR-014`). | Resolved (`RT-01`) |
| **Constant synth tones sound noisy on mono video** | Anomaly-first gain/timbre restraint (`<= 0.12` soft baseline vs. prominent anomaly bursts) + Before/After A/B Diff + Radial Sonar + transcript (`FR-006`, `FR-013`). | Resolved (`TOP3-01`, `RT-02`) |
| **Judges view browser snippet box as a toy** | Real `.cpuprofile` / Chrome Trace JSON & Node/Python stack-log drag-and-drop + 1-click Kiro `bugfix.md` export (`FR-014`, `FR-016`). | Resolved (`TOP3-02`, `TOP3-04`) |
| **Rapid stepping floods `aria-live` / Web Speech queue** | Debounced `aria-live="polite"` (`>= 180 ms`) + `speechSynthesis.cancel()` + `S` / `M` toggles (`FR-009`). | Resolved (`RT-03`) |
| **Kiro `PostFileSave` skips human edits** | Paired with `PreTaskExec` (`exit 2`), `Stop` (`{"decision":"block"}`), and `npm run verify:kiro -- --offline-fallback` (`FR-012`). | Resolved (`RT-05`) |
| **Kiro Credit Conservation (`Dec 2–4 Crunch`)** | Dec 1 credit form cutoff has passed; keep hooks at `0` credits (`"type": "command"`) and route boilerplate to `0.05x–0.25x` models (`§8.3`). | Active |
