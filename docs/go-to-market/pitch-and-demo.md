# EchoTrace: Acoustic Code Sonar — Positioning, Demo Script & Go-To-Market Playbook

- **Product:** **EchoTrace: Acoustic Code Sonar** (`C7` — *Anomaly-First WebAudio Echolocation Profiler, `.cpuprofile`/Stack Importer & Eyes-Free `role="treegrid"` Debugger*)
- **Event:** Kiroween Hackathon 2026 (`https://kiroween2026.devpost.com/`)
- **Submission Cutoff:** **Friday, Dec 4, 2026, 2:00 PM PST** (`Saturday, Dec 5, 2026, 3:30 AM IST`)
- **Live URL Uptime Commitment:** Continuous `$0/mo` unauthenticated HTTPS access through **January 29, 2027**
- **Target Tracks & Prize Stack:**
  - **Primary Category:** **Best Frankenstein** (`$5,000`) — *and **Overall Top-3** (`$10,000–$30,000`) engineering swing*
  - **Stackable Cash Bonuses:** **Best Kiro Crew App** (`$1,000`) + **Best Demo Bonus** (`$1,000`)
  - **Stackable Non-Cash Bonuses:** **Blog Post Bonus** (`2,000 Kiro credits`) + **Social Blitz** (`3-month Kiro Pro+`)

---

## 1. Core Positioning & Anti-Cliché Framing

> **Binding Positioning Rule:** **Never pitch EchoTrace as "spooky sound effects when your code runs."** Pitch EchoTrace as a **mono-legible Acoustic Code Sonar and Eyes-Free `role="treegrid"` Debugger** that gives ears to dead walls of stack-trace text and multi-megabyte `.cpuprofile` flamegraphs—and closes the loop by generating Kiro `bugfix.md` specs and letting judges *hear* the fix verify live.

### 1.1 One-Line Pitch & 10-Second Framing
- **Category Pitch:** *"EchoTrace: Acoustic Code Sonar stitches live JS/TS AST & Python `sys.settrace` Web Workers, real V8 `.cpuprofile` / stack-trace parsers, an anomaly-first WebAudio echolocation radar, and a keyboard-first `role="treegrid"` with 1-click Kiro `bugfix.md` export so any developer—blind or sighted—can hear an N+1 loop or infinite recursion in 4 seconds before reading a line of code."*
- **Why Top-3 Competitive (`TOP3-01`–`TOP3-05`):**
  - **Zero Audio Fatigue:** Healthy code stays whisper-quiet; **only anomalies sing out** (stuttering sawtooth N+1 bursts, rising pentatonic recursion, discordant halt chimes), paired with a side-by-side **Before vs. After Audio Diff**.
  - **Real Production Inputs:** Drag in any real V8/Node `.cpuprofile` or Node/Python/Vitest/Pytest failure log alongside live-editable code.
  - **Eyes-Free Challenge Mode (`B`) + Radial Echolocation Radar:** Lets sighted judges test debugging purely by ear in 4 keystrokes (`Alt+ArrowDown`), then lift the veil onto the culprit line.
  - **Closed-Loop Kiro Repair:** Emits a valid Kiro `bugfix.md` spec (`export_bugfix_spec`) and verifies fixes via `compare_traces` MCP + Kiro Crew (`app.json`) + `v1` blocking hooks.

### 1.2 Judge-by-Judge Appeal Matrix (Kiroween 2026 Panel)

| Judge & Role | Primary Rubric Focus | Exact EchoTrace Proof That Lands With Them |
|---|---|---|
| **Massimo Re Ferre** *(Sr. Principal PM, Kiro)* | **Technological Implementation & Impact** | EchoTrace solves real debugging pain (`.cpuprofile` + N+1 detection), exports native Kiro `bugfix.md` specs, and verifies the resolved fix via `compare_traces` MCP. |
| **Floor Mesters** *(Sr. Manager, UX, Kiro)* | **Design (20%) & Presentation (20%)** | Dark-room obsidian/cyan/amber **Radial Echolocation Radar**, **Eyes-Free Challenge Mode (`B`)**, Before/After Diff bar, `0` critical/serious `axe-core` errors, and `0ms` cold-start hook. |
| **Zezhen Xu** *(SDE, Kiro)* | **Technological Implementation (20%)** | 5-tool `trace-sonifier` JSON-RPC 2.0 `stdio` MCP (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`), `v1` `PostFileSave`/`PreTaskExec`/`Stop` hooks, Power, EARS PBT, and Crew `app.json` with explicit `"resources"`. |
| **Geethanjali Jayakumar Uma** *(Kiro Specialist TAM, AWS)* | **Potential Impact & Production Viability** | Handles real V8 `.cpuprofile` & stack traces locally at `$0/mo` with zero expiring API keys and continuous static HTTPS uptime through **Jan 29, 2027**. |
| **Asad Mohiuddin** *(AI Executive & Kiro Ambassador, Symmetry Group)* | **Applied AI / Agent Architecture** | Deterministic `@echotrace/core` telemetry feeding Kiro Crew (`trace-profiler`, `audio-composer`, `aria-navigator`) and `bugfix.md` repair rather than a shallow prompt wrapper. |
| **Jason Andersen** *(VP & Principal Analyst, Moor Insights & Strategy)* | **Innovation / Idea (20%) & Differentiation** | Escapes the "browser snippet toy" trap by unifying live profiling, `.cpuprofile` parsing, acoustic sonar, and Kiro Bugfix Specs. |
| **Vivek Velso** *(CTO & AWS Hero, Genari AI / Waltsoft Inc.)* | **Execution Honesty & Reliability (`G4` / `G7`)** | Live `12 -> 4` edit proportionality, `Worker.terminate()` on `while True`, blocked `fetch`/`urllib`/`js`, and zero `eval()` on `.cpuprofile` imports. |
| **Sergio Rodriguez Inclan** *(Sr. Cloud Architect & Kiro Ambassador, Jalasoft)* | **Architecture & Separation of Concerns** | Single zero-DOM `@echotrace/core` shared across Web Workers, Radial Radar UI, 5-tool MCP, and `scripts/verify-kiro.mjs`. |
| **Dustin Ellis** *(Founder & Kiro Ambassador, Rethrow)* | **Real-World Utility & Adoption** | Any engineer can drop a real slow `.cpuprofile` or crash log at the live URL with zero install and jump straight to the culprit via `Alt+ArrowDown`. |
| **Sameer Ali** *(Creator, `coding.kitty`)* | **Presentation (20%) & Demo Clarity** | Opens on a 6-second **Eyes-Free Blindfold Audio Challenge (`Run A vs. Run B`)** anyone gets immediately, verified in mono laptop audio under `2:35`. |

---

## 2. Timeboxed `2:35` (`155s`) Narrated Demo Script

- **Hard Video Cap:** `<= 3:00` (`180s`). **Planned Runtime:** **`2:35` (`155s`)**.
- **Audio Verification Mandate (`RT-02`):** Export and verify **1-channel mono downmix** (`ffmpeg -ac 1`) on laptop speakers at 50% volume. Healthy calls stay soft (`<= 0.12` gain) so narration and anomaly bursts stay crystal clear.

### Beat-by-Beat Script (`0:00` – `2:35`)

> **Checked against the build on `2026-12-03`, after the workspace redesign (Wave 4g):** every button name, caption and number below is what the app in this repository shows (`tests/e2e/blind-first.spec.ts`, `tests/e2e/workspace.spec.ts`, `node scripts/test-mcp-loop.mjs`). Run A is the **slow** cart and Run B is the **fix**. Re-check this script after any change to the presets. Total voiceover is about 300 words in 155 s, so the sound gets moments to itself.
>
> **Where things are in the workspace:** the **Program** list, **Run trace**, **Play sound**, **Stop** and **Export bugfix.md** are in the header. The **Sound track** under it draws every sound of the run, and a line follows the sound while it plays. Below it, the **Finding** sits over the **Source code** on the left, and the **Call tree** over the view tabs (**Sonar**, **Flame view**, **Compare**, **Transcript**, **Open a file**, **Guide**) on the right. The caption line, the B, S and M switches and the Python engine status are in the bar along the bottom. Record at 1920 x 1080 or 1536 x 864: everything is on one screen from 1240 x 600 up.

#### **0:00–0:20 (`20s`) — Hear the bug, then its fix, before reading code (`TOP3-01`, `TOP3-05`)**
- **Screen Action:** Open the live URL. Say the first sentence, press **Hear a bug, then its fix** in the hero, and stay quiet for the 7 seconds of sound.
- **What Judges See & Hear:**
  - `0:03–0:08`: **Run A, the slow shopping cart.** One soft pluck, then 7 sawtooth bursts about 0.67 s apart (4.7 s in all): `priceCart` calling `findProduct` once per cart item. The radar turns amber; the caption reads "The slow version. Hear the buzzing stutter? That is wasted work, repeated over and over."
  - `0:08`: 300 ms of silence.
  - `0:08–0:10`: **Run B, the Map fix.** About 1.7 s of soft plucks and higher triangle notes, no stutter. Caption: "The fixed version. The same job, calm and quiet."
  - A screen reader hears the same story from the page's polite region: "Playing Run A, the slow shopping cart." / "Now Run B, the fixed shopping cart." / "Done. Run B took 9 fewer steps (49 to 40), hotspots went from 7 to 0."
- **Voiceover (~40 words):**
  > *"Don't read anything. Just listen. ... That buzzing is a shopping cart searching the whole catalogue again for every item. Now the fix: the same job, calm. You heard the bug, and its fix, before seeing a line of code."*

#### **0:20–0:55 (`35s`) — Find it without looking, then in a real profile (`TOP3-02`, `TOP3-03`)**
- **Screen Action:**
  1. (`0:20–0:38`) Scroll to **Try it** and press the story card **The slow shopping cart**: the workspace opens with it chosen in the **Program** list. Press **Run trace**. The Finding reads "Traced 49 steps across depth 3. Hotspot: priceCart at line 11 calls findProduct 6 times, and every call runs its own loop (21 loop ticks in all)." and the sound track fills with seven amber bursts. Press **B**: the code is veiled. Press **Go to the culprit in the call tree** (in Eyes-Free mode the button does not name the culprit): focus lands on the `priceCart` row and its stutter plays again. Press **B** again to lift the veil: line 11 is highlighted in the source beside the tree, and the caption line says "Source revealed. Culprit: priceCart, line 11, 7 steps, 6 loop ticks, hotspot. Code: function priceCart(ids) {".
  2. (`0:38–0:55`) In the **Program** list choose **Hunt 3: Real V8 .cpuprofile Slow Checkout Trace** (a recorded `node --cpu-prof` run) and press **Run trace**: "Profiled 285 samples across depth 12. Hotspot: findProduct (270 samples) at line 3." Press **Go to the culprit**: focus jumps 12 levels down (`checkout > lineTotal > findProduct`), and the name still fits on its row. Optionally drag your own `.cpuprofile` or a failing test log onto the window; it is parsed in the browser and never uploaded, and the result shows in the Finding even if the **Open a file** tab is closed.
- **Voiceover (~75 words):**
  > *"Now hide the code. One button puts keyboard focus on the culprit, and you hear its stutter again. Lift the veil: line 11, priceCart, calling findProduct six times. For a screen reader every row is a sentence: function, line, depth, state, then the line of code. And it reads real files: a Chrome or Node CPU profile, or a failing test log. Twelve levels deep, one action lands on the function holding 270 of 285 samples."*

#### **0:55–1:40 (`45s`) — Closed-Loop Kiro `bugfix.md` + 5-Tool MCP + Crew + Blocking Hooks (`TOP3-04`, `RT-05`)**
- **Screen Action:**
  1. (`0:55–1:12`) Choose **Hunt 1: JS N+1 cart lookup (Run A)** in the **Program** list again and press **Run trace** (until you do, a note at the top of the Finding says it still shows the last run of the recorded slow checkout), then press **Export bugfix.md**. Show the 3 blocks: Current Behavior says `priceCart` "calls `findProduct` (line 4) 6 times, and those calls take 21 loop ticks and 27 steps ... (N+1)"; Expected Behavior asks that each `findProduct` call be made cheap "so the 21 loop ticks spent inside `findProduct` fall to near zero"; Unchanged Behavior uses `SHALL CONTINUE TO`. Press **Copy markdown** and switch to Kiro IDE (`echotrace/`).
  2. (`1:12–1:28`) Show Kiro Crew (`app.json` + `trace-profiler`, `audio-composer`, `aria-navigator` with explicit `"resources"`) calling `trace-sonifier` MCP (`inspect_trace`, `export_bugfix_spec`, `compare_traces`) backed by the exact same `@echotrace/core`, applying the Map fix and showing **`compare_traces` confirm `hotspotDelta: -7`** ("Steps 49 -> 40 (-9, -18.4%); hotspots 7 -> 0"). Restart the MCP server first if `packages/core` was rebuilt since Kiro started it, so it serves the current wording.
  3. (`1:28–1:40`) Trigger `v1` `.kiro/hooks/trace-a11y-gate.json` (`PreTaskExec` `exit 2` / `Stop` JSON `block`) on a deliberate invariant regression -> resolve and show `npm run verify:kiro` green (`exit 0`).
- **Voiceover (~95 words):**
  > *"Press Export bugfix.md to turn that stutter into a 3-block Kiro bugfix spec that names the repeated call and the 21 loop ticks to remove. Inside Kiro IDE, our Kiro Crew—backed by our 5-tool `trace-sonifier` stdio MCP and `echotrace` Power—diagnoses the hotspot from the exact same `@echotrace/core` package, applies the fix, and verifies via `compare_traces` that the stutter vanished. Meanwhile, EARS PBT and zero-credit `v1` `PreTaskExec` and `Stop` hooks physically block any regression to monotonicity, circuit bounds, or `role='treegrid'` invariants."*

#### **1:40–2:15 (`35s`) — Background Pyodide `sys.settrace` + Infinite-Loop Circuit Breaker (`RT-01`)**
- **Screen Action:**
  1. (`1:40–1:55`) Switch back to the browser, check the status bar says **Python Engine: Ready**, choose **Hunt 2: Python sys.settrace infinite spiral** (`def loop(n): return loop(n + 1)`) in the **Program** list and press **Run trace**. The finding reads "Halted at step 997: TraceLimitExceeded in loop() at depth 997, line 1." (Python's own recursion limit trips first, inside the 5,000-step and 2.5 s limits), with the red circuit-breaker banner. Press **Play sound**: the notes climb, then the descending halt chime.
  2. (`1:55–2:15`) Choose **Stress: while (true) (step guard)** under **More programs** in the **Program** list and run it: halted at **5,000** steps. Then **Stress: native regex (watchdog kills the Worker)**: native work the tracer cannot see is killed by the 2,500 ms watchdog, a clean Worker starts, and the Finding shows "Circuit breaker restarts: 1". Press the arrow keys in the call tree right away to show the page never froze.
- **Voiceover (~65 words):**
  > *"Python runs too, under sys.settrace in a network-isolated Pyodide Worker. An endless recursion halts cleanly, with a falling chime and the exact frame named. A tight while-true stops at five thousand steps. And work the tracer cannot see, like a runaway regular expression, is killed by a 2.5-second watchdog, with a fresh Worker ready. The page never freezes."*

#### **2:15–2:35 (`20s`) — Resolved Audio Closer, Clean Repo & Live `$0/mo` URL**
- **Screen Action:** Open the **Compare** tab and press **Compare Run A vs Run B**: the sound track draws Run A's amber bursts, the 300 ms pause, then Run B's calm notes, the chips read Steps `-9 (-18.4%)`, Hotspots `-7`, and Run B plays calm. Then flash the Playwright run (137 passed, including axe-core with 0 critical or serious violations) + `npm run verify:kiro -- --offline-fallback` green + public GitHub (`/.kiro/`, `app.json`, MIT `LICENSE`), and end on the live `$0/mo` HTTPS URL.
- **Voiceover (~45 words):**
  > *"Hear that? Calm. Bug resolved, and measured: nine fewer steps, zero hotspots. EchoTrace: Acoustic Code Sonar is one static web app, zero servers, zero API keys, zero serious accessibility violations, with the whole Kiro harness in the repo. Try the live URL and hear your code."*

---

## 3. Devpost Submission Copy (`https://kiroween2026.devpost.com/`)

### Project Name & Tagline
- **Project Name:** `EchoTrace: Acoustic Code Sonar`
- **Tagline:** *Hear N+1 loops, recursion spikes, and `.cpuprofile` bottlenecks in 4 seconds—an anomaly-first WebAudio echolocation debugger, Eyes-Free `role="treegrid"`, and closed-loop Kiro `bugfix.md` toolchain.*

### Inspiration
Visual flamegraphs and linear stack dumps exclude blind and eyes-free developers—and bury N+1 loops inside multi-megabyte `.cpuprofile` hairballs for everyone else. At the same time, naive "audio trace" experiments turn noisy quickly by playing harsh tones on every single call frame.

We built **EchoTrace: Acoustic Code Sonar** for the **Frankenstein** track to stitch three disparate systems—**real AST/bytecode/profile telemetry**, **anomaly-first musical WebAudio echolocation**, and **semantic WAI-ARIA `role="treegrid"` + Kiro `bugfix.md` automation**—so any developer can hear a bug in 4 seconds, locate it in 4 keystrokes, and verify the fix by ear.

### What It Does
- **Anomaly-First WebAudio Sonar & Before/After Audio Diff:** Healthy shallow code plays a soft, non-fatiguing baseline pulse (`sine <= 0.12` gain) while anomalies stand out unmistakably—rising harmonic pentatonic pitch for depth, lowpass sawtooth pulse stutters for N+1 loops, and a descending discordant chime for halts—with side-by-side **Compare Run A vs. Run B** playback.
- **Live JS/TS + Background Pyodide `sys.settrace` + Real `.cpuprofile` / Stack-Log Drop-In (`3` Acoustic Bug Hunts):** Ships with three instant playable Hunts (*N+1 Cart Lookup Blindfold A/B*, *Python `sys.settrace` Infinite Spiral*, and *Sample V8 `.cpuprofile` Slow Checkout*), instant `<100ms` JS/TS AST tracing (`0` main-thread `eval()`), async Pyodide `sys.settrace` (`maxSteps: 5000` / `timeoutMs: 2500` + `Worker.terminate()`), plus drag-and-drop parsing for real **V8 `.cpuprofile` / Chrome Trace JSON** and **Node/Python/Vitest/Pytest stack traces**.
- **Radial Echolocation Radar & Eyes-Free Challenge Mode (`B`):** Live `AnalyserNode`-driven dark-room radar (`>= 4.5:1` contrast, `prefers-reduced-motion` safe) synchronized with a mouse-free `role="treegrid"` (`Arrow*`, `Alt+Arrow*`, `Home/End`, debounced `aria-live="polite"` with `speechSynthesis.cancel()`), plus a 1-key **`B` Eyes-Free Blindfold Mode** so any judge can locate bugs purely by ear.
- **1-Click Kiro `bugfix.md` Export & 5-Tool `trace-sonifier` MCP:** Exports detected bottlenecks directly into Kiro's 3-block Bugfix Spec format (`Current Behavior` / `Expected Behavior` / `SHALL CONTINUE TO`) and closes the verification loop via Kiro Crew (`app.json`) and `compare_traces`.

### How We Built It & How We Used Kiro
Built as `1` `$0/mo` static Vite + React + TypeScript + Web Workers SPA backed by a shared zero-DOM `@echotrace/core` library powering:
1. **`AGENTS.md` + Workspace Skills (`.kiro/skills/`):** `/echotrace-profiler`, `/echotrace-sonar`, and `/echotrace-a11y`.
2. **EARS Specs + IDE PBT (`.kiro/specs/echotrace/`):** `requirements.md` (`R1`–`R6`), `design.md` (`PBT-01`–`PBT-09`), and 66h wave `tasks.md`.
3. **Layered Steering (`.kiro/steering/`):** Always-on `product.md`, `tech.md`, `structure.md`, plus `fileMatch` `aria-audio-rules.md`.
4. **5-Tool `trace-sonifier` MCP & Power (`.kiro/settings/mcp.json`, `.kiro/powers/echotrace/`):** `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`.
5. **Synchronized Kiro Crew (`app.json`, `agents/*.json`, `.kiro/agents/*.json`):** `trace-profiler`, `audio-composer`, `aria-navigator` with `"includeMcpJson": true`, V3 `"permissions.rules"`, and explicit steering + `skill://` resources.
6. **Zero-Credit `v1` Blocking Hooks (`.kiro/hooks/trace-a11y-gate.json`):** `SessionStart`, `PostFileSave`, `PreTaskExec` (`exit 2`), `Stop` (`exit 0` JSON `{"decision":"block"}`), mirrored by `npm run verify:kiro` (findings logged in `docs/KIRO_EVIDENCE.md`).

---

## 4. Bonus Blog Post Outline (`2,000` Kiro Credits Target)

> **Compliance Rule:** Publish publicly during **Oct 30 – Dec 4, 2026**, explicitly include **`Kiroween Hackathon 2026`**, and paste the URL on Devpost.

- **Working Title:** *Hearing N+1 Loops in 4 Seconds: Building EchoTrace Acoustic Code Sonar with Kiro Crew, `bugfix.md` Specs, and WebAudio for Kiroween Hackathon 2026*
- **Sections:** (1) Why visual flamegraphs & noisy audio probes both fail; (2) Anomaly-first WebAudio + Before/After Diff + Radial Echolocation Radar; (3) Dual isolated Workers + real `.cpuprofile` / stack-log ingestion at `$0/mo`; (4) Eyes-Free Mode (`B`), `role="treegrid"`, and `@axe-core/playwright`; (5) Closed-loop Kiro (`bugfix.md` export, 5-tool MCP, Kiro Crew `app.json`, `v1` `exit 2` / `Stop` hooks).

---

## 5. `#KiroweenHackathon26` Social Blitz Drafts (`3-Month Kiro Pro+` Target)

> **Hard Format Rule:** **`#KiroweenHackathon26` MUST be the literal first characters of the post.**

### Draft A — X (Twitter) *(278 chars)*
```text
#KiroweenHackathon26 Built EchoTrace: Acoustic Code Sonar—drop a .cpuprofile or live TS/Python bug, toggle Eyes-Free Mode (B), and hear N+1 loops in 4s before exporting a Kiro bugfix.md spec! Favorite Kiro feature: 5-tool MCP + Kiro Crew + v1 exit-2 hooks verifying the fix by ear!
```

### Draft B — LinkedIn
```text
#KiroweenHackathon26 Just shipped EchoTrace: Acoustic Code Sonar for the Frankenstein track!

Close your eyes for 4 seconds and compare Run A vs. Run B: healthy code whispers a soft baseline pulse, while N+1 loops erupt into an accelerating sawtooth stutter and runaway recursion trips a 5,000-step circuit breaker chime—backed by a live Radial Echolocation Radar and WAI-ARIA role="treegrid".

Beyond live JS/TS & isolated Pyodide sys.settrace Web Workers, EchoTrace parses real V8 .cpuprofile files and Node/Python stack logs, offers an Eyes-Free Challenge Mode (B), and emits a 1-click Kiro bugfix.md spec so Kiro Crew fixes the hotspot and verifies the resolved audio diff via our trace-sonifier MCP!

Try the zero-backend $0/mo web app and inspect the MIT repo (with root /.kiro/ and Kiro Crew app.json) in our Kiroween 2026 submission.
```

---

## 6. Hard Judge Q&A (Pre-Answered)

### Q1: *"Isn't audio debugging noisy on real 100-frame code?"*
**Answer:** That's why EchoTrace v2 enforces **anomaly-first acoustic restraint**: healthy shallow calls play a soft low-gain sine pulse (`<= 0.12`), so only **depth climbs** (monotonic pentatonic pitch), **N+1 loop amplification** (sawtooth stutter bursts), and **exceptions/halts** (descending discordant chime) cut through—and **Compare Run A vs. Run B** isolates the exact delta in under 4 seconds, verified in 1-channel mono audio.

### Q2: *"Do real blind or senior engineers actually paste 15-line snippets into a browser box?"*
**Answer:** Alongside the `<100ms` instant live runner (great for quick tests and Python `sys.settrace`), EchoTrace natively ingests **drag-and-dropped V8 `.cpuprofile` / Chrome Trace JSON files** and **real Node/Python/Vitest/Pytest stack-trace failure logs** (`importers.ts`, zero `eval()`), and emits a Kiro **`bugfix.md`** spec straight from the detected hotspot—making it useful on real multi-file codebases Monday morning.

### Q3: *"Why doesn't `PostFileSave` miss manual human edits, and how do we know `.kiro/` is load-bearing?"*
**Answer:** `.kiro/hooks/trace-a11y-gate.json` pairs `PostFileSave` with blocking `PreTaskExec` (`exit 2`), `Stop` (`{"decision":"block"}`), and `npm run verify:kiro` parity for manual edits and CI. And `.kiro/` is doubly load-bearing: shared `@echotrace/core` drives the 5-tool `trace-sonifier` MCP (`.kiro/settings/mcp.json`), Power, Crew (`app.json`), EARS PBT, and `bugfix.md` export directly.

### Q4: *"What happens on mono laptop speakers or when a judge watches muted?"*
**Answer:** `StereoPannerNode` is strictly additive (`[-0.45, +0.45]`). Pitch, pulse density, timbre, and halt chimes carry 100% of the signal in mono, while the **Sound track** (every sound drawn in time and pitch, with a playhead on the audio clock), the live `AnalyserNode` **Radial Echolocation Radar**, the **Flame view**, and the **`aria-live="polite"` caption line and transcript** make every event legible muted or via screen reader (`0` critical/serious `axe-core` violations).
