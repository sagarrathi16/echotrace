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

#### **0:00–0:20 (`20s`) — The 6-Second Blindfold Challenge (`TOP3-01`, `TOP3-03`, `TOP3-05`)**
- **Screen Action:** Start directly in **Eyes-Free Mode (`B`)**—code pane veiled behind the dark-room curtain, Radial Echolocation Radar centered. Click **Compare Run A vs. Run B**.
- **What Judges See & Hear:**
  - `0:04–0:07`: **Run A** plays a calm, even 4-beat `sine` pulse (`cyan` radial ripples).
  - `0:07–0:11`: `300 ms` gap -> **Run B** erupts into an accelerating sawtooth N+1 stutter (`amber` shockwave rings on the Radial Radar while the beat-synced cursor locks every burst onto `line 12` and its `role="treegrid"` row) + `aria-live` caption `"Run B regression: +380% steps, N+1 hotspot in fetchUserOrders"`.
  - `0:12–0:20`: Press `Alt+ArrowDown` inside `role="treegrid"` -> press **`B`** to lift the Blindfold Curtain, revealing the exact highlighted culprit line!
- **Voiceover (~45 words):**
  > *"Don't look at any code—just listen for four seconds. Here's Run A... Now Run B. You just heard an N+1 loop regression before reading a single line. In Eyes-Free Mode, one shortcut jumps straight to the culprit—lift the veil, and EchoTrace pins the exact line."*

#### **0:20–0:55 (`35s`) — Live Proportionality + Real `.cpuprofile` Drop-In (`TOP3-02`, `G4`)**
- **Screen Action:**
  1. (`0:20–0:32`) Edit the visible TypeScript loop bound (`12 -> 4`) and re-run (`Ctrl+Enter`) — step count, Flame-Radar spike, and audio burst drop proportionally (`G4` anti-stub proof). Toggle `S` (`Mute Speech / Earcons Only`) while stepping rapidly (`20` keys) to prove zero `aria-live` chatter flood.
  2. (`0:32–0:55`) Drag-and-drop a real **V8 `.cpuprofile`** file onto the Profile Dropzone. Within `<200ms`, the Radial Radar and `role="treegrid"` populate from real sample hit counts; press `Alt+ArrowDown` to land immediately on the hottest bottleneck node (`renderInvoiceRows`) and replay its burst (`Enter`).
- **Voiceover (~70 words):**
  > *"Zero canned JSON: drop the loop bound from 12 to 4 and steps, sonar rings, and pulses drop live. And EchoTrace goes beyond toy snippets—drop in a real multi-megabyte V8 `.cpuprofile` from Node or Chrome, and our pure-TypeScript parser maps thousands of samples straight into the Radial Radar and semantic `role='treegrid'`, so one `Alt+ArrowDown` lands on your hottest bottleneck."*

#### **0:55–1:40 (`45s`) — Closed-Loop Kiro `bugfix.md` + 5-Tool MCP + Crew + Blocking Hooks (`TOP3-04`, `RT-05`)**
- **Screen Action:**
  1. (`0:55–1:12`) Click **Export Kiro `bugfix.md`** -> show the generated 3-block Kiro Bugfix Spec (`Current Behavior` / `Expected Behavior` / `SHALL CONTINUE TO`) and switch to Kiro IDE (`echotrace/`).
  2. (`1:12–1:28`) Show Kiro Crew (`app.json` + `trace-profiler`, `audio-composer`, `aria-navigator` with explicit `"resources"`) calling `trace-sonifier` MCP (`inspect_trace`, `export_bugfix_spec`, `compare_traces`) backed by the exact same `@echotrace/core`, fixing the hotspot and showing **`compare_traces` confirm `hotspotDelta: -1`**.
  3. (`1:28–1:40`) Trigger `v1` `.kiro/hooks/trace-a11y-gate.json` (`PreTaskExec` `exit 2` / `Stop` JSON `block`) on a deliberate invariant regression -> resolve and show `npm run verify:kiro` green (`exit 0`).
- **Voiceover (~95 words):**
  > *"Click Export Kiro Bugfix Spec to turn that acoustic anomaly into a 3-block Kiro `bugfix.md`. Inside Kiro IDE, our Kiro Crew—backed by our 5-tool `trace-sonifier` stdio MCP and `echotrace` Power—diagnoses the hotspot from the exact same `@echotrace/core` package, applies the fix, and verifies via `compare_traces` that the stutter vanished. Meanwhile, EARS PBT and zero-credit `v1` `PreTaskExec` and `Stop` hooks physically block any regression to monotonicity, circuit bounds, or `role='treegrid'` invariants."*

#### **1:40–2:15 (`35s`) — Background Pyodide `sys.settrace` + Infinite-Loop Circuit Breaker (`RT-01`)**
- **Screen Action:**
  1. (`1:40–1:55`) Switch back to the browser SPA, select **Python (`sys.settrace`)** (`Python Engine: Ready`), and run `def loop(n): return loop(n+1); loop(0)`.
  2. (`1:55–2:15`) Watch steps halt cleanly at **`maxSteps: 5000`**, hear the descending discordant chime, see the crimson Radial Radar halt marker, and watch focus land on `TraceLimitExceeded` (`"Halted at step 5000: TraceLimitExceeded in loop(n), depth 64"`). Prove zero UI freeze by pressing `ArrowUp` and clicking Reset immediately (`Worker.terminate()` guards tight `while True` at `2500ms`).
- **Voiceover (~65 words):**
  > *"Switch to live Python `sys.settrace` inside a network-isolated Pyodide Worker. Run an infinite recursion: at 5,000 steps our circuit breaker trips cleanly, plays the discordant halt chime, and lands screen-reader focus directly on `TraceLimitExceeded`. Even tight `while True` loops terminate via `Worker.terminate()` at 2.5 seconds with zero UI freeze."*

#### **2:15–2:35 (`20s`) — Resolved Audio Closer, Clean Repo & Live `$0/mo` URL**
- **Screen Action:** Play the fixed Run B chord (`"0 hotspots — verified"`), flash `@axe-core/playwright` `0 violations` + `npm run verify:kiro -- --offline-fallback` green + public GitHub (`/.kiro/`, `app.json`, MIT `LICENSE`), and end on the live `$0/mo` HTTPS URL.
- **Voiceover (~45 words):**
  > *"Hear that clean chord—bug resolved. EchoTrace: Acoustic Code Sonar ships as one `$0/mo` static web app with zero servers, zero API keys, zero `axe-core` violations, and root `/.kiro/` + Kiro Crew `app.json`. Try the live URL and hear your code's bugs."*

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
**Answer:** `StereoPannerNode` is strictly additive (`[-0.45, +0.45]`). Pitch, pulse density, timbre, and halt chimes carry 100% of the signal in mono, while the live `AnalyserNode` **Radial Echolocation Radar**, **Flame-Radar**, and **`aria-live="polite"` transcript** make every event 100% legible muted or via screen reader (`0` critical/serious `axe-core` violations).
