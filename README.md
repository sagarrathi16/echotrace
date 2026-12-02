# EchoTrace: Acoustic Code Sonar

> **Kiroween 2026 Entry** — Targeting **Frankenstein** *(Primary)* + **Best Kiro Crew App** + **Best Demo Bonus** + **Overall Top-3**  
> **Repository:** <https://github.com/sagarrathi16/echotrace> | **License:** [MIT](LICENSE)  
> **Project Status:** Pre-build Kiro specification & harness initialized cleanly on Dec 2, 2026 (`0` pre-Oct-30 code; `Wave 0 -> Wave 4` implementation executed inside Kiro IDE).

**EchoTrace: Acoustic Code Sonar** stitches isolated client-side execution tracing, real V8 `.cpuprofile` / stack-trace parsing, anomaly-first mono-safe WebAudio echolocation, a semantic WAI-ARIA `role="treegrid"` explorer, and closed-loop Kiro `bugfix.md` generation onto one deterministic TypeScript core (`@echotrace/core`) so blind, low-vision, and sighted developers can **hear N+1 loops, recursion spikes, and bottlenecks in 4 seconds** before reading a single line of code.

---

## Core Architecture & Capabilities

1. **Dual Isolated Workers + Real Production Importers (`3` Instant Acoustic Bug Hunts):**
   - **Hunt 1 — `N+1 Cart Lookup Blindfold` (`<100 ms` JS/TS AST Worker):** Acorn + TypeScript type-stripping Worker comparing a slow nested-loop checkout (`Run A`) against an indexed `Map` fix (`Run B`).
   - **Hunt 2 — `Python sys.settrace Infinite Spiral`:** Background-warmed Pyodide `sys.settrace` Web Worker bounded by `maxSteps: 5000` and `timeoutMs: 2500` + `Worker.terminate()` respawn (degrades gracefully to `Python Engine: Offline` if WASM CDN is unavailable).
   - **Hunt 3 — `Real V8 .cpuprofile Slow Checkout`:** Deterministic zero-`eval()` parser (`<= 5 MiB`, capped at `5000` nodes) for Chrome/Node `.cpuprofile`, Chrome Trace JSON, and Node/Python/Vitest/Pytest stack-trace failure logs—plus drag-and-drop for your own files (`0` server uploads).
   - **Strict Sandbox Security:** Zero `eval()`/`new Function()` on `window`; shadows `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator`, and `importScripts` in JS Worker and poisons `urllib`, `http`, `socket`, `js`, and `pyodide_js` in Pyodide Worker.

2. **Anomaly-First Mono-Safe WebAudio Sonar & Beat-Synced Cursor:**
   - **Quiet Baseline, Unmistakable Anomalies:** Healthy shallow frames stay soft (`sine`, `gain <= 0.12`), while call depth climbs a monotonic pentatonic pitch scale, N+1 loops erupt into accelerating `2400 Hz`-lowpass sawtooth bursts (`<= 3` concurrent voices), and errors/halts play a descending discordant chime.
   - **Compare Run A vs. Run B:** Sequential A -> `300 ms` gap -> B playback verified for 1-channel mono laptop speaker legibility (`StereoPannerNode` additive only).
   - **Beat-Synced Visual Parity (`<= 32 ms`):** Live `AnalyserNode` **Radial Echolocation Radar**, **Flame-Radar**, source-line highlight, and focused `role="treegrid"` row step together in lockstep (`prefers-reduced-motion` compliant, `>= 4.5:1` contrast).

3. **WAI-ARIA `role="treegrid"` & Eyes-Free Challenge Mode (`B`):**
   - Complete mouse-free navigation (`ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight`, `Alt+ArrowUp` parent jump, `Alt+ArrowDown` next hotspot jump, `Home`/`End`, `Enter`/`Space`).
   - **`B`** toggles **Eyes-Free Challenge Mode** (veiling visual source lines while keeping radar, `treegrid`, keyboard navigation, and live audio active).
   - Debounced `aria-live="polite"` captions (`>= 180 ms`) + `window.speechSynthesis?.cancel()` + `Mute Speech / Earcons Only` (`S`) & `Mute All Audio` (`M`), gated to `0` critical/serious `@axe-core/playwright` violations.

4. **Closed-Loop Kiro `bugfix.md` & Load-Bearing Kiro Suite (`/.kiro` Included at Root):**
   - **Root Contract & Steering:** [`AGENTS.md`](AGENTS.md) + [`.kiro/steering/`](.kiro/steering/) (`product.md`, `tech.md`, `structure.md`, `aria-audio-rules.md`).
   - **Workspace Skills:** [`.kiro/skills/echotrace-{profiler,sonar,a11y}/SKILL.md`](.kiro/skills/echotrace-profiler/SKILL.md) (`/echotrace-profiler`, `/echotrace-sonar`, `/echotrace-a11y`).
   - **5-Tool `trace-sonifier` Stdio MCP & Power:** [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) & [`.kiro/powers/echotrace/`](.kiro/powers/echotrace/) exposing `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, and `export_bugfix_spec` (`0` stdout bytes on notifications).
   - **Synchronized Kiro Crew:** [`app.json`](app.json), [`agents/`](agents/trace-profiler.json), and [`.kiro/agents/`](.kiro/agents/trace-profiler.json) (`trace-profiler`, `audio-composer`, `aria-navigator`) with `"includeMcpJson": true`, CLI V3 `"permissions.rules"`, and explicit steering + `skill://` resources.
   - **EARS Specs, 9 PBTs & `v1` Zero-Credit Command Hooks:** [`.kiro/specs/echotrace/`](.kiro/specs/echotrace/requirements.md) (`R1`–`R6`, `PBT-01`–`PBT-09`, `Wave 0`–`Wave 4`) + [`.kiro/hooks/trace-a11y-gate.json`](.kiro/hooks/trace-a11y-gate.json) (`SessionStart`, `PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `exit 0` JSON `block`) backed by [`scripts/verify-kiro.mjs`](scripts/verify-kiro.mjs).

---

## Repository Structure

```text
echotrace/
├── .kiro/                      # Committed at repo root (NEVER .gitignore'd)
│   ├── agents/                 # Workspace Kiro IDE / CLI V3 specialist agents
│   ├── skills/                 # /echotrace-profiler, /echotrace-sonar, /echotrace-a11y
│   ├── hooks/                  # v1 zero-credit command gates (trace-a11y-gate.json)
│   ├── powers/echotrace/       # agent-plugins.org v1.0.0 Power bundle
│   ├── settings/mcp.json       # 5-tool trace-sonifier stdio MCP config
│   ├── specs/echotrace/        # EARS requirements, PBT-01..PBT-09 design, Wave 0..4 tasks
│   └── steering/               # Line-1 YAML steering rules
├── agents/                     # Crew agent definitions referenced by app.json (synced with .kiro/agents/)
├── apps/web/                   # Static $0/mo Vite + React + TS + Web Workers SPA (target)
├── packages/core/              # @echotrace/core (zero-DOM deterministic core)
├── packages/mcp/               # @echotrace/mcp (5-tool JSON-RPC 2.0 stdio server)
├── tests/e2e/                  # Playwright keyboard + @axe-core/playwright suites
├── docs/                       # PRD, architecture, 66h execution plan, pitch script, compliance, KIRO_EVIDENCE.md
├── scripts/verify-kiro.mjs     # Cross-platform Kiro verification & hook gate script
├── AGENTS.md                   # Root Kiro working agreement
├── KIRO_HANDOFF.md             # Wave 0–4 orchestration, skills, and model guide
├── app.json                    # Kiro Crew App manifest
├── LICENSE                     # MIT License
└── package.json                # npm workspaces + prepare / preverify:kiro build scripts
```

---

## Setup, Kiro IDE Trust & Verification

### 1. Open in Kiro IDE
1. Clone this repository (`git clone https://github.com/sagarrathi16/echotrace.git`) and open the root folder in **Kiro IDE** (`kiro .`).
2. Click **Trust Workspace** when prompted so `autoApprove` in [`.kiro/settings/mcp.json`](.kiro/settings/mcp.json) connects all 5 `trace-sonifier` MCP tools without manual confirmation prompts.
3. Follow [`KIRO_HANDOFF.md`](KIRO_HANDOFF.md) to execute `Wave 0 -> Wave 4` and record real Kiro verification logs in [`docs/KIRO_EVIDENCE.md`](docs/KIRO_EVIDENCE.md).
4. **Hook Parity:** `PostFileSave` triggers automatically on Kiro agent edits under `apps/` and `packages/`, while `PreTaskExec` (`exit 2`), `Stop` (`exit 0` JSON `block`), and `npm run verify:kiro` enforce identical invariants on human edits and CI across Windows (`execute_pwsh`) and macOS/Linux (`execute_bash`).

### 2. Run Commands

**Pre-Build Kiro Harness Verification (current repository state before `Wave 0`):**
```bash
node scripts/verify-kiro.mjs --offline-fallback
```

**Full Clean-Room Build, Tests & Local Dev (once `Wave 0–4` workspaces are implemented):**
```bash
npm ci
npm test
npm run verify:kiro -- --offline-fallback
npm run build
npm run dev
```

*(Root `"prepare"` and `"preverify:kiro"` scripts compile `packages/core` and `packages/mcp` automatically on `npm ci`, keeping clean clones runnable offline.)*

---

## Hosting, Video & Submission Links

- **Live Deployed App (`$0/mo` static SPA, `0` backend servers, `0` API keys):** *Pending `Wave 4` static deploy to Cloudflare Pages / Vercel (target unauthenticated HTTPS `HTTP 200` through Jan 29, 2027).*
- **Demo Video (`<= 3:00`, public on YouTube, mono-verified):** *Pending `Wave 4` recording (`2:35` target per [`docs/go-to-market/pitch-and-demo.md`](docs/go-to-market/pitch-and-demo.md)).*

---

## Originality, License & Third-Party Disclosure

- **Original Work (Started Oct 30 – Dec 4, 2026):** All source code, Kiro specifications, and documentation in this repository are authored specifically for **Kiroween 2026**. Zero pre-Oct-30 project codebases or legacy billing/Python 2 stubs exist.
- **License:** Open-source under the **MIT License** — see [`LICENSE`](LICENSE).
- **Declared Third-Party Open-Source Libraries:** `acorn`, `acorn-walk`, `typescript`, `zod`, `react`, `react-dom`, `vite`, `pyodide` *(optional client-side Python WASM Worker)*, `vitest`, `fast-check`, `@playwright/test`, and `@axe-core/playwright` (declared in workspace `package.json` manifests upon `Wave 0` setup).
