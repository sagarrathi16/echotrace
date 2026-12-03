# EchoTrace: Acoustic Code Sonar

> **Hear slow or broken code in 4 seconds—before reading a single line.**  
> **Kiroween 2026 Entry** — **Frankenstein** *(Primary)* + **Best Kiro Crew App** + **Best Demo Bonus**  
> **Repository:** <https://github.com/sagarrathi16/echotrace> | **License:** [MIT](LICENSE)  
> **Live app:** <https://echotrace-7yf.pages.dev> (static Cloudflare Pages site, `$0/mo`, `0` servers, `0` API keys)  
> **Demo video (2:55):** <https://youtu.be/k5F3JXjQ-dA>
> **Current Status:** App, story-driven site, `@echotrace/core`, `trace-sonifier` MCP and the Kiro harness are built and verified (`Wave 0 -> Wave 3` complete, `T4.1` E2E + axe-core audit complete, deployed; Wave 4f blind-first review; Wave 4g one-screen workspace with a sound track and view tabs: 214 unit tests and 137 Playwright tests passing). The demo video is published ([watch it on YouTube](https://youtu.be/k5F3JXjQ-dA)); the Devpost submission is the remaining step. The visual language is documented in [`DESIGN.md`](DESIGN.md).

---

## The 15-Second Idea (No Coding Jargon)

Have you ever heard a good car mechanic listen to an engine for three seconds and immediately say, *"Something is knocking inside cylinder two"*—before even popping the hood?

**EchoTrace does the exact same thing for software.**

When a program slows down, repeats wasted work, or gets stuck in an infinite loop, developer tools normally dump giant walls of text or dense pixel charts on screen. That leaves blind and low-vision engineers out—and wastes everyone else's time scanning thousands of lines for one tiny mistake.

**EchoTrace turns running software into simple, intuitive sound + an interactive sonar radar:**

| What the code is doing | What you hear | What you see on screen |
|---|---|---|
| **Healthy, normal code** | A soft, quiet, steady hum *(never annoying or loud)* | Calm dark-room cyan ripples |
| **Wasted repeated work ("N+1 loop")** | A fast, unmistakable **buzzing stutter** | Amber shockwave pulse locked onto the exact offending line |
| **Deeper nested calls** | Smooth musical notes climbing gently upward in pitch | Concentric depth rings + expanding radar sweep |
| **Crash or infinite loop** | A clear **stop chime** as EchoTrace safely halts it | Crimson halt ring with keyboard focus on the exact error |

### Why It Feels Like Magic: "Compare Before vs. After" + Blindfold Mode
1. **Hear a bug disappear in 3 seconds:** Press **Hear a bug, then its fix** on the front page (or **Compare Run A vs Run B** in the workspace's Compare tab)—you hear the choppy stutter of broken code pause briefly, then smooth out into a calm, clean chord once fixed.
2. **Play the 6-Second Blindfold Challenge (Press `B`):** Hide all the code on screen, listen to the sonar, tap your arrow keys 3–4 times to land straight on the broken piece purely by ear, and lift the veil to reveal the exact highlighted line.
3. **1-Click Repair Blueprint:** Turn any discovered slowdown into a ready-to-run **Kiro `bugfix.md`** fix plan so Kiro repairs the bug and lets you *hear* the fix verified afterward.

---

## Try the 3 Built-In "Acoustic Bug Hunts"

Open the site and press **Hear a bug, then its fix**, or scroll to **Try it** and press **Open the workspace** (a full-window mode; the link `/#workspace` opens it directly, and Esc or the Back button closes it). **Upload a file** in Try it, or drop or paste one anywhere on the story page, and the workspace opens with that file analysed. In the workspace, the header holds the **Program** list, **Run trace**, **Play sound**, **Stop** and **Export bugfix.md**; the **Sound track** under it draws every sound of the run, with a line that follows the audio; the **Finding** and the **Source code** sit beside the **Call tree** and the view tabs (Sonar, Flame view, Compare, Transcript, Open a file, Guide); and the bar along the bottom carries the caption line and the B, S and M switches. On a laptop or desktop screen it all fits at once. EchoTrace ships with three live interactive examples *(nothing you load is ever uploaded to a server)*:

1. **Hunt 1 — The Slow Shopping Cart (`Run A vs. Run B`):** Compare a slow nested cart lookup against a fast indexed fix. *(Instant JS/TS browser runner, `< 100 ms`)*
2. **Hunt 2 — The Runaway Spiral (Infinite Loop Safety):** Run Python code that recurses forever—watch EchoTrace halt it (Python's recursion limit trips at step 997, inside the 5,000-step and 2.5 s limits; a `while True:` loop is stopped at 5,000 steps) and shut it down cleanly without freezing your browser.
3. **Hunt 3 — Real App Slowdown File (`.cpuprofile` & Error Logs):** Drop a real Chrome/Node performance recording or test crash log into the window and navigate straight to the slowest function by keyboard or ear.

---

## Who EchoTrace Helps

- **Blind & Low-Vision Developers:** Full keyboard-only navigation and polite screen-reader summaries instead of inaccessible visual-only flamegraphs. After a run, **Go to the culprit** puts keyboard focus on the problem row of the call tree; every row reads as a sentence (function, line, depth, loop ticks, state) and the spoken caption adds that line of code. While a sound plays, EchoTrace says only what is playing, then the result when the sound ends, so speech never covers the sound you are listening to. The story page speaks too: the hero's before/after names each half and reads the result. Windows High Contrast keeps toggle states, the active row and the culprit line visible.
- **Any Software Engineer:** Catch hidden loop regressions and multi-megabyte trace bottlenecks in seconds—even while looking away or watching a muted visual sonar.
- **Kiro Teams:** Connect sound diagnosis directly to Kiro's spec, multi-agent Crew, MCP server, and automated regression guardrails.

---

## Technical Architecture & Deep Dive

Beneath its simple experience, EchoTrace stitches **execution analysis**, **mono-safe WebAudio DSP**, **WAI-ARIA accessibility**, and **Kiro engineering workflows** onto a single zero-DOM deterministic TypeScript core (`@echotrace/core`):

### 1. Isolated Browser Workers & Real File Importers (`apps/web` + `packages/core`)
- **Zero-Cold-Start JS/TS AST Worker:** Strips TypeScript types (`typescript`), instruments functions and loops via `acorn` + `acorn-walk` (`enter`, `exit`, `loopTick`, `throw`, `limit`), and executes inside a dedicated Web Worker (`< 100 ms`). Dead/commented loops emit `0` ticks.
- **Async Pyodide `sys.settrace` Worker:** Initializes Python tracing in the background with an accessible readiness pill (`Warming -> Ready -> Offline`). If WASM/CDN is blocked or offline, degrades cleanly to `Python Engine: Offline` while keeping JS/TS, `.cpuprofile`, and stack-log parsing 100% functional.
- **Hard Circuit Breakers & Sandbox Isolation:** Enforces `maxSteps = 5000`, `timeoutMs = 2500`, `maxSourceBytes = 131072` (`128 KiB`), plus a main-thread `Worker.terminate()` + respawn watchdog. Forbids `eval()`/`new Function()` on `window`; shadows `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator`, and `importScripts` inside JS Workers, and blocks `urllib`, `http`, `socket`, `js`, and `pyodide_js` inside Python Workers.
- **Zero-`eval()` Production Importers (`importers.ts`):** Uses strict `JSON.parse()` only (`maxProfileBytes = 5 MiB`, capped at `5000` tree frames) to analyze V8 `.cpuprofile`, Chrome `traceEvents` JSON, and Node/Python/Vitest/Pytest stack-trace failure logs.

### 2. Anomaly-First Mono-Safe WebAudio & Beat-Synced Sonar (`sonifier.ts` + `diff.ts`)
- **Quiet Baseline (`gain <= 0.12`):** Healthy shallow calls (`!isHotspot && !exception && !limitExceeded && depth <= 2`) stay soft `sine` pulses (`pulseCount === 1`) so long traces never produce noisy MIDI clutter.
- **Multi-Axis Escalation:**
  - *Recursion Depth:* Strictly monotonic C-minor pentatonic mapping (`baseFrequencyHz(b) > baseFrequencyHz(a)` for `b > a`, bounded `< 6000 Hz`).
  - *N+1 / Hot Loops (`loopTicks >= 8` or sibling amplification):* Shifts to `'sawtooth'` pulse bursts (`2400 Hz` lowpass filter, up to `18 Hz` pulse rate, `<= 3` simultaneous voices).
  - *Errors / Halts:* Synthesizes a descending discordant chime.
- **Mono-First Guarantee & Live Visual Lockstep:** `StereoPannerNode` is strictly additive (`[-0.45, +0.45]`) so 1-channel mono laptop speakers preserve 100% of cues. Audio runs through a real `AnalyserNode` driving **Radial Echolocation Sonar** (`VisualSonarCanvas`) and `FlameRadar`, while `SonificationCue.line` drives a **`<= 32 ms` beat-synced cursor** across code lines, sonar rings, and `role="treegrid"` rows (`prefers-reduced-motion` safe, `>= 4.5:1` contrast).
- **Before/After Audio Diff (`diffTraces`):** Computes quantitative deltas (`stepDelta`, `hotspotDelta`, `maxDepthDelta`, `haltedResolved`) and plays sequential `Run A -> 300 ms gap -> Run B`.

### 3. Semantic `role="treegrid"`, Eyes-Free Mode (`B`) & Speech Hygiene
- **Genuine WAI-ARIA `treegrid`:** Emits `role="row"`, `role="gridcell"`, `aria-level >= 1`, parent-only `aria-expanded`, `1 <= aria-posinset <= ariaSetSize`, and full keyboard navigation (`ArrowUp`/`Down`/`Left`/`Right`, `Alt+ArrowUp` parent jump, `Alt+ArrowDown` next hotspot jump, `Home`/`End`, `Enter`/`Space`).
- **Screen-Reader Safe Speech Queue:** Debounces `aria-live="polite"` captions by `>= 180 ms`, forbids `aria-live="assertive"` flooding, invokes `window.speechSynthesis?.cancel()` before any new utterance, and honors `Mute Speech / Earcons Only` (`S`) and `Mute All Audio` (`M`).
- **Automated Gate:** Verified across landing, active trace, Eyes-Free Mode (`B`), `TraceLimitExceeded`, and `S`/`M` muted states with **`0` critical/serious `@axe-core/playwright` violations**.

### 4. Load-Bearing Kiro Suite (`/.kiro` Committed at Root)
Shared `@echotrace/core` powers both the browser SPA and the entire Kiro engineering surface:
- **Working Agreement & Steering:** [`AGENTS.md`](AGENTS.md) + [`.kiro/steering/`](.kiro/steering/) (`product.md`, `tech.md`, `structure.md`, and `fileMatch` `aria-audio-rules.md`).
- **Workspace Skills:** [`.kiro/skills/`](.kiro/skills/echotrace-profiler/SKILL.md) (`/echotrace-profiler`, `/echotrace-sonar`, `/echotrace-a11y`).
- **5-Tool `trace-sonifier` Stdio MCP & Power:** [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) + [`.kiro/powers/echotrace/`](.kiro/powers/echotrace/) providing `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, and `export_bugfix_spec` (`0` stdout bytes on JSON-RPC notifications).
- **Synchronized Kiro Crew:** [`app.json`](app.json), [`agents/`](agents/trace-profiler.json), and [`.kiro/agents/`](.kiro/agents/trace-profiler.json) (`trace-profiler`, `audio-composer`, `aria-navigator`) configured with `"includeMcpJson": true`, CLI V3 `"permissions.rules"`, and explicit steering + `skill://` resources.
- **EARS Specs, 9 PBTs & `v1` Zero-Credit Hooks:** [`.kiro/specs/echotrace/`](.kiro/specs/echotrace/requirements.md) (`R1`–`R6`, `PBT-01`–`PBT-09`, `Wave 0`–`Wave 4`) + [`.kiro/hooks/trace-a11y-gate.json`](.kiro/hooks/trace-a11y-gate.json) (`SessionStart`, `PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `exit 0` STDOUT JSON `{"decision":"block"}`) backed by [`scripts/verify-kiro.mjs`](scripts/verify-kiro.mjs).

---

## Repository Map

```text
echotrace/
├── .kiro/                      # Committed at repo root (NEVER .gitignore'd)
│   ├── agents/                 # Kiro IDE / CLI V3 specialist agents
│   ├── skills/                 # /echotrace-profiler, /echotrace-sonar, /echotrace-a11y
│   ├── hooks/                  # v1 zero-credit command gates (trace-a11y-gate.json)
│   ├── powers/echotrace/       # agent-plugins.org v1.0.0 Power bundle
│   ├── settings/mcp.json       # 5-tool trace-sonifier stdio MCP config
│   ├── specs/echotrace/        # EARS requirements, PBT-01..PBT-09 design, Wave 0..4 tasks
│   └── steering/               # Line-1 YAML steering rules
├── agents/                     # Crew agent definitions referenced by app.json
├── apps/web/                   # Static $0/mo Vite + React + TS + Web Workers SPA (apps/web/public/_headers holds the CSP)
├── packages/core/              # @echotrace/core (zero-DOM deterministic core)
├── packages/mcp/               # @echotrace/mcp (5-tool JSON-RPC 2.0 stdio server)
├── tests/e2e/                  # Playwright keyboard + @axe-core/playwright suites
├── docs/                       # PRD, architecture, 66h execution plan, pitch script, compliance, KIRO_EVIDENCE.md
├── scripts/verify-kiro.mjs     # Cross-platform Kiro verification & hook gate script
├── scripts/serve-dist.mjs      # Serves apps/web/dist with the same _headers Cloudflare Pages applies (used by Playwright)
├── scripts/smoke-live.mjs      # Smoke test of a deployed URL (headers, Workers, Pyodide, axe)
├── AGENTS.md                   # Root Kiro working agreement
├── DESIGN.md                   # Visual design language (palette, type, motion, accessibility rules)
├── KIRO_HANDOFF.md             # Wave 0–4 orchestration, skills, and model guide
├── app.json                    # Kiro Crew App manifest
├── LICENSE                     # MIT License
└── package.json                # npm workspaces + prepare / preverify:kiro build scripts
```

---

## Setup, Kiro IDE Trust & Running Commands

### Open in Kiro IDE
1. Clone this repository (`git clone https://github.com/sagarrathi16/echotrace.git`) and open the root folder in **Kiro IDE** (`kiro .`).
2. Click **Trust Workspace** when prompted so `autoApprove` in [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) connects all 5 `trace-sonifier` MCP tools without manual prompts.
3. Follow [`KIRO_HANDOFF.md`](KIRO_HANDOFF.md) to execute `Wave 0 -> Wave 4` and record verified sessions in [`docs/KIRO_EVIDENCE.md`](docs/KIRO_EVIDENCE.md).
4. **Hook Parity:** `PostFileSave` runs automatically on Kiro agent edits under `apps/` and `packages/`, while `PreTaskExec` (`exit 2`), `Stop` (`exit 0` JSON `block`), and `npm run verify:kiro` enforce the exact same gates on manual edits and CI across Windows (`execute_pwsh`) and macOS/Linux (`execute_bash`).

### Commands
**Kiro Harness Check:**
```bash
node scripts/verify-kiro.mjs --offline-fallback
```

**Clean-Room Install, Tests, Build & Dev Server:**
```bash
npm ci
npm test
npm run verify:kiro -- --offline-fallback
npm run build
npm run dev
```

**Browser tests (Playwright + axe-core) and deploy:**
```bash
npx playwright test                      # builds, serves dist with the real CSP headers, runs the AC-mapped suite
npm run deploy:pages                     # build + wrangler pages deploy (run "npx wrangler login" once)
npm run smoke:live -- https://echotrace-7yf.pages.dev   # checks the deployed site end to end
```

*(Root `"prepare"` and `"preverify:kiro"` compile `packages/core` and `packages/mcp` automatically on `npm ci`, keeping clean clones offline-verifiable.)*

---

## Live App & Demo Video

- **Live Deployed App (`$0/mo` static site, `0` servers, `0` API keys):** <https://echotrace-7yf.pages.dev> on Cloudflare Pages. Every page and Worker is served with a least-privilege `Content-Security-Policy` ([`apps/web/public/_headers`](apps/web/public/_headers)): the page runs no `eval` and no remote script, the JS tracer Worker (the only place user code runs) can reach nothing, and the Python Worker can reach only the pinned Pyodide CDN.
- **Demo Video (`2:55`, public on YouTube):** <https://youtu.be/k5F3JXjQ-dA>. It plays the slow cart lookup against its Map fix by ear, the blindfold run, the `bugfix.md` export, the `trace-sonifier` MCP check in Kiro, a real `.cpuprofile`, and the Python halt. The pitch plan is in [`docs/go-to-market/pitch-and-demo.md`](docs/go-to-market/pitch-and-demo.md).

---

## Originality, License & Open-Source Disclosure

- **Original Work (Started Dec 2, 2026):** All source code, Kiro specs, and documentation are authored specifically for **Kiroween 2026** (`>= Oct 30` window; zero legacy stubs or pre-existing templates).
- **License:** Open-source under the **MIT License** — see [`LICENSE`](LICENSE).
- **Declared Third-Party Open-Source Libraries:** `acorn`, `acorn-walk`, `typescript`, `zod`, `react`, `react-dom`, `vite`, `pyodide` *(optional client-side Python WASM Worker)*, `vitest`, `fast-check`, `@playwright/test`, and `@axe-core/playwright` (installed via `package.json` in `Wave 0`).
