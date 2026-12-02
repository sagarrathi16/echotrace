# Execution Plan — C7. EchoTrace (Kiroween 2026 — 66-Hour Crunch Schedule)

- **Product:** **EchoTrace: Acoustic Code Sonar** (`C7` Primary — *v2 Top-3 Upgrade*: Frankenstein `$5,000` + Best Kiro Crew App `$1,000` + Best Demo Bonus `$1,000` + Overall Top-3 `$10,000–$30,000` + Blog Post `2,000` Kiro credits + Social Blitz `3-mo Kiro Pro+`)
- **Backup Pivot Targets:** `C4. RuleSpine` (Skeleton Crew, 2-app tile scope) / `C11. CryptGraph` (Costume / Resurrection)
- **Authoritative Inputs:** `product/PRD.md` (`FR-001`–`FR-016`, `NFR-001`–`NFR-007`, `AC-001`–`AC-020`), `AGENTS.md`, `.kiro/specs/echotrace/{requirements,design,tasks}.md`
- **Target Workspace & Repo:** Standalone `echotrace/` handed cleanly to Kiro IDE, pushed to a **brand-new public GitHub repository** created inside **Oct 30 – Dec 4, 2026** with root MIT `LICENSE` (verify visible in GitHub *About*), root `/.kiro/` committed (never `.gitignore`d) (`AC-013`).
- **Remaining Window (`2026-12-02` Start):** **Wed Dec 2, 2026 AM IST** through **Fri Dec 4, 2026 2:00 PM PST (`Sat Dec 5, 3:30 AM IST`)** (**~66.5 calendar hours** -> **~40–44 focused build hours** with `>= 3h` early submission buffer).

---

## 1. 66-Hour Sprint Calendar & Hard Cutoffs (`Dec 2 – Dec 4, 2026`)

> **Timezone Reference:** `PST = UTC-8`, `IST = UTC+5:30` (`IST = PST + 13h 30m`). Note: the Dec 1 4,000-credit request window closed **Tue Dec 1, 12:00 PM PST** (`Wed Dec 2, 1:30 AM IST`) — conserve Kiro credits by routing boilerplate to `0.05x–0.25x` models (`Qwen3 Coder Next`, `MiniMax M2.5`), using `Auto`/`Claude Sonnet 4.5` for core DSP & Workers, and running `"type": "command"` (`0`-credit) hooks.

| Window | PT (PST, UTC-8) | IST (`UTC+5:30`) | Wave / Gate | Hard Deliverable & Cutoff Rule |
|---|---|---|---|---|
| **Hours 0–3 (`Wave 0`)** | Tue Dec 1 PM PT | **Wed Dec 2 AM – Noon IST** | **Wave 0: Vertical Falsifier Spike (`AC-016`)** | Init `tsconfig*.json` + `npm install`, confirm `git check-ignore .kiro` exits `1`, prove JS/TS AST Worker (`<100ms`), `.cpuprofile` parser, **timeboxed (`<= 90m`) Pyodide `sys.settrace` spike** (`Offline` fallback ready), mono WebAudio + beat-synced cue cursor, minimal `role="treegrid"` + `B` Eyes-Free + `axe-core`, and 5-tool MCP handshake. |
| **Hours 3–12 (`Wave 1`)** | Tue Dec 1 Night PT | **Wed Dec 2 PM – Night IST** | **Wave 1: `@echotrace/core` + 9 PBTs** | Complete `types`, `instrumentor`, `importers`, `analyzer`, `diff`, `sonifier` (incl. `SonificationCue.line`), `bugfix-spec`, `aria-validator`, `presets` (**3 Acoustic Bug Hunts** `REQ-01.4`), and pass `PBT-01`–`PBT-09`. |
| **Hours 12–16 (`Wave 2`)** | Wed Dec 2 Midnight PT | **Thu Dec 3 Early AM IST** | **Wave 2: 5-Tool `@echotrace/mcp` & Evidence Log** | Implement & verify `packages/mcp` (`trace-sonifier` stdio compliance, Zod bounds, zero stdout on notifications), pass `npm run verify:kiro -- --offline-fallback`, and log findings in `docs/KIRO_EVIDENCE.md`. |
| **Hours 16–36 (`Wave 3`)** | Wed Dec 2 Day PT | **Thu Dec 3 Day – Night IST** | **Wave 3: Workers, Dropzone, Radial Sonar & Cockpit (`apps/web`)** | Ship `js-tracer.worker.ts`, `pyodide-tracer.worker.ts`, `2500ms` `Worker.terminate()` watchdog, `ProfileDropzone`, **3 Bug Hunts**, `DiffCompareBar`, `VisualSonarCanvas` (**Radial Echolocation Radar** + `<= 32ms` beat-synced cursor `REQ-03.5`), `FlameRadar`, `TraceTreeGrid` (`role="treegrid"`), `EyesFreeCurtain` (`B`), `BugfixDrawer` (`bugfix.md`), and debounced speech (`>= 180ms`, `cancel()`). |
| **Hours 36–48 (`Wave 4a` — CODE FREEZE)** | **Thu Dec 3, 2:00 PM PST** | **Fri Dec 4, 3:30 AM – Morning IST** | **Wave 4a: `@axe-core` E2E, Clean-Room Build & Hard Code Freeze** | Run `npm ci && npm test && npm run verify:kiro -- --offline-fallback && npm run build && npx playwright test` (`0` axe critical/serious across all 5 states); **Deploy static `$0/mo` SPA** to Cloudflare Pages / Vercel & test live HTTPS incognito load. **Lock feature code!** |
| **Hours 48–63 (`Wave 4b`)** | **Thu Dec 3 PM – Fri Dec 4, 11:00 AM PST** | **Fri Dec 4 Day – Night IST** | **Wave 4b: Mono `2:35` Video, Blog, Social & Final Verify** | Record `2:35` (`<= 180s`) demo video opening on the 6s Eyes-Free Run A vs. Run B hook; **downmix with `ffmpeg -ac 1` and verify on laptop speakers** (`RT-02`); publish Public YouTube video; verify GitHub repo **About** badge shows **MIT License** & `/.kiro/` committed; publish Blog (`Kiroween Hackathon 2026`) & Social (`#KiroweenHackathon26` first); finalize `docs/KIRO_EVIDENCE.md`. |
| **TARGET SUBMIT (`>= 3h` EARLY)** | **Fri Dec 4, 11:00 AM PST** | **Sat Dec 5, 12:30 AM IST** | **Final Submission Lock** | Submit complete Devpost entry on `https://kiroween2026.devpost.com/` (`Frankenstein` + `Best Kiro Crew App` + `Best Demo Bonus` + Blog + Social + public GitHub + live HTTPS URL + public YouTube `<= 3:00` video) **`>= 3 hours` before hard cutoff**. |
| **HARD DEADLINE** | **Fri Dec 4, 2:00 PM PST** | **Sat Dec 5, 3:30 AM IST** | **Devpost Close (Zero Extensions)** | **Zero edits permitted after deadline** (repo, video, live URL locked through **Jan 29, 2027**). |

---

## 2. Standalone Workspace Layout (`echotrace/`)

```text
echotrace/
├── AGENTS.md                       # Root auto-loaded Kiro contract & safety bounds
├── LICENSE                         # MIT License (top-level OSI requirement + GitHub About badge)
├── README.md                       # 1-command boot, workspace trust note, 3 Bug Hunts, deps disclosure
├── KIRO_HANDOFF.md                 # Model strategy, skill commands & Wave 0 starter prompt
├── package.json                    # Workspaces: packages/*, apps/*; scripts: prepare, preverify:kiro, verify:kiro
├── app.json                        # Kiro Crew manifest (name: "echotrace", skills, highlights, mcpServers, agents)
├── agents/                         # Synced with .kiro/agents/ (includeMcpJson: true, permissions.rules, skill:// + steering resources)
├── .kiro/                          # COMMITTED AT REPO ROOT (NEVER in .gitignore)
│   ├── agents/                     # Workspace Kiro IDE / CLI V3 discovered agents
│   ├── skills/echotrace-{profiler,sonar,a11y}/SKILL.md
│   ├── specs/echotrace/{requirements,design,tasks}.md  # EARS R1–R6 + PBT-01–PBT-09 + Waves 0–4
│   ├── steering/{product,tech,structure,aria-audio-rules}.md
│   ├── hooks/trace-a11y-gate.json  # "version": "v1" (SessionStart, PostFileSave, PreTaskExec exit 2, Stop exit 0 JSON block)
│   ├── settings/mcp.json           # Registers trace-sonifier stdio MCP (node packages/mcp/dist/index.js)
│   └── powers/echotrace/           # plugin.json + mcp.json + mcp-entry.mjs + skills/echotrace/SKILL.md
├── packages/{core,mcp}/            # Zero-DOM TS core + 5-tool JSON-RPC 2.0 stdio MCP server
├── apps/web/                       # Vite + React + TS + Web Workers static $0/mo SPA
├── tests/e2e/                      # Playwright keyboard traversal + @axe-core/playwright + circuit-breaker E2E
├── docs/{KIRO_EVIDENCE.md,product/,engineering/,go-to-market/,ideation/,research/,submission/}
└── scripts/verify-kiro.mjs         # Cross-platform Node gate (--session-start, --changed, --pre-task, --stop-gate, --offline-fallback)
```

---

## 3. Hour 0–3 Vertical Falsifier Sprint (`AC-016` — Mandatory Go / Pivot Gate)

Execute **all five falsification spikes** inside the **first 3 hours** *before* cockpit styling:
- **`FALSIFY-00`:** `npm install` + `tsconfig*.json` setup, `node scripts/verify-kiro.mjs --offline-fallback` green, `git check-ignore .kiro` exits `1`.
- **`FALSIFY-01` (Workers, Circuit Breaker & `.cpuprofile` + 90-min Pyodide Timebox):** JS/TS Acorn AST Worker runs in `<100ms`, `parseCpuProfile()` parses a real `.cpuprofile` in `<200ms`, and Pyodide `sys.settrace` Worker halts infinite recursion / `while True` cleanly (`maxSteps <= 5000` / `<= 2500ms` via `Worker.terminate()`). *If Pyodide CDN WASM proves flaky inside 90 minutes, keep `Python Engine: Offline` graceful fallback and finish full JS/TS + `.cpuprofile` + stack-log pipeline cleanly.*
- **`FALSIFY-02` (Anomaly-First Mono Audio, A/B Diff & Beat-Synced Cursor):** Verify over **1-channel mono laptop speakers** (`gain <= 0.12` healthy baseline vs. rising depth pitch vs. N+1 sawtooth burst vs. halt chime AND sequential `Run A -> 300ms -> Run B`) while `AnalyserNode` drives Radial Sonar + line cursor (`REQ-03.5`).
- **`FALSIFY-03` (`role="treegrid"` + Eyes-Free Mode `B` + `axe-core`):** Keyboard traversal (`Arrow*`, `Alt+Arrow*`, `Home/End`), `>= 180ms` debounced `aria-live="polite"`, `B` Blindfold toggle, and `0` critical/serious `@axe-core/playwright` violations.
- **`FALSIFY-04` (5-Tool MCP + `v1` Hooks):** Verify `trace-sonifier` `initialize` + silent `notifications/initialized` + all 5 tools (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`), plus `node scripts/verify-kiro.mjs --offline-fallback --test-negative-fixture` (`exit 2`) and `--stop-gate --test-negative-fixture` (`exit 0` + JSON `block`).

### Explicit Hour-3 Pivot Trigger
If JS AST tracing (`FALSIFY-01`) OR mono audio legibility (`FALSIFY-02`) fails irredeemably inside Hour 3, archive `echotrace/` and pivot immediately to `C4. RuleSpine` (Skeleton Crew) or `C11. CryptGraph`. Otherwise lock `C7. EchoTrace` 100% and push straight through Waves 1–4.

---

## 4. Clean-Room Verification, Mono Audio & Scope-Reduction Ladder

### 4.1 Clean-Room Freeze Sequence (Before Code Freeze)
```powershell
Remove-Item -Recurse -Force node_modules, packages\core\dist, packages\mcp\dist, apps\web\dist -ErrorAction SilentlyContinue
npm ci
npm test
npm run verify:kiro -- --offline-fallback
npm run build
npx playwright install chromium
npx playwright test
```

### 4.2 Mono Audio Export Verification (`RT-02` / `NFR-003`)
Before uploading to YouTube:
1. Downmix final video: `ffmpeg -y -i echotrace-demo.mp4 -ac 1 -c:v copy echotrace-mono-test.mp4`.
2. Play on **built-in laptop speakers at 50% volume** (no headphones) confirming clear voiceover separation, depth pitch climb, N+1 stutter, and discordant halt chime, plus beat-synced visual highlight lockstep (`REQ-03.5`) when muted.

### 4.3 Scope-Reduction Ladder (If Schedule Compresses Inside 66 Hours)
| Cut Priority | Cut / Defer Item | Savings | Core Integrity Preserved? |
|---|---|---|---|
| **Cut 1 (First)** | Stretch `.echotrace.json` snapshot export button (`§5.1 STRETCH`) | `~2 hrs` | **Yes** — SPA, audio, `treegrid`, `bugfix.md`, MCP unaffected. |
| **Cut 2** | Live WASM Pyodide runtime if CDN/bundler stalls past 90 min in Wave 0 (keep Python AST/traceback log analysis + `Python Engine: Offline` UI pill) | `~5 hrs` | **Yes** — Hunt 1 (JS N+1 A/B) & Hunt 3 (`.cpuprofile`) + stack logs run 100% live (`FR-001`, `FR-014`). |
| **Cut 3** | Advanced TypeScript syntax sugar beyond TS type-stripping (keep standard TS functions, interfaces, types, loops) | `~2.5 hrs` | **Yes** — `FR-001` AST Worker executes real TS/JS in `<100ms`. |
| **Cut 4 (Last)** | Optional `window.speechSynthesis` toggle (keep semantic `role="treegrid"` + debounced `aria-live="polite"` + WebAudio earcons + `M` mute) | `~2 hrs` | **Yes** — NVDA/JAWS/VoiceOver read `aria-live="polite"` natively (`0` axe errors). |
| **NEVER CUT (Tier 0)** | (1) Instant `<100ms` JS AST Worker + `.cpuprofile`/stack importers + `maxSteps: 5000` / `timeoutMs: 2500` circuit breaker; (2) Anomaly-first mono WebAudio (`<=0.12` healthy baseline) + A/B Diff + `AnalyserNode` Radial Radar + beat-synced cursor (`REQ-03.5`) + Flame-Radar + live transcript; (3) Real `role="treegrid"` + Eyes-Free Mode `B` + `@axe-core/playwright`; (4) Shared `@echotrace/core` + 5-tool MCP + Power + Crew (`app.json`, `agents/`, `.kiro/agents/`, `.kiro/skills/`) + EARS PBT (`PBT-01`–`PBT-09`) + `v1` hooks + `verify:kiro`; (5) `$0/mo` static deploy + `<= 3:00` 6s-blindfold mono YouTube video. | `0 hrs` | **Non-Negotiable** |
