# Kiro Build & Verification Evidence Log (`docs/KIRO_EVIDENCE.md`)

> Log real dated Kiro IDE / CLI / Crew runs, `fast-check` PBT counterexamples caught, `PreTaskExec`/`Stop` hook blocks resolved, and `trace-sonifier` MCP calls here as you build. Copy concrete specifics from this file into the Devpost **"How we used Kiro"** field and Kiroween blog post—never fabricate metrics or runs.

## Session Summary Template

| Date & Time (IST/PT) | Kiro Mode & Model Used | Wave / Task IDs | Key Output / Hook / PBT Finding | Status |
|---|---|---|---|---|
| `YYYY-MM-DD HH:MM` | Kiro IDE Spec / Crew / CLI (`model`) | `Wave X (T...)` | e.g., `Stop` hook caught missing `cue.line`; `PBT-02` fixed pitch monotonicity at depth `22+` | Verified |

---

## Verified Harness Baseline (Pre-Code Setup — `2026-12-02`)
- **Workspace Root:** Standalone repository root (`echotrace/`) with zero pre-scaffolded product `src/` files so Kiro authors `packages/core`, `packages/mcp`, `apps/web`, and `tests/e2e` cleanly from spec.
- **Kiro Artifacts Configured:**
  - `AGENTS.md` + 4 `.kiro/steering/*.md` rules
  - 3 workspace skills: `.kiro/skills/echotrace-{profiler,sonar,a11y}/SKILL.md`
  - EARS Specs & 9 PBTs: `.kiro/specs/echotrace/{requirements,design,tasks}.md`
  - Synchronized Crew (`app.json` + `.kiro/agents/*.json` + `agents/*.json` with `includeMcpJson: true`, `skill://` resources, V3 `permissions.rules`)
  - 5-tool `trace-sonifier` MCP (`.kiro/settings/mcp.json`) & Power (`.kiro/powers/echotrace/`)
  - Zero-credit `v1` hooks (`.kiro/hooks/trace-a11y-gate.json`: `SessionStart`, `PostFileSave`, `PreTaskExec` `exit 2`, `Stop` `exit 0` JSON `block`) verified by `scripts/verify-kiro.mjs`.

---

## Wave 0–4 Live Engineering Evidence *(Fill During Build)*

### 1. Spec & PBT Counterexamples Caught
- *(Log any `fast-check` / Kiro Correctness counterexamples discovered during `Wave 0–1` and how you resolved them.)*

### 2. Hook Blocks (`PostFileSave` / `PreTaskExec` / `Stop`) Caught
- *(Log exact times `.kiro/hooks/trace-a11y-gate.json` blocked a broken ARIA tree, missing `gain <= 0.12` baseline, or invalid schema before commit.)*

### 3. Kiro Crew & `trace-sonifier` MCP Loop
- *(Log concrete runs of `trace-profiler`, `audio-composer`, `aria-navigator` and MCP `inspect_trace` -> `export_bugfix_spec` -> `compare_traces` showing measurable delta reduction.)*

---

## Wave 0 Evidence: FALSIFY-00..04 (`2026-12-02`, 10:13-11:11 IST, Windows / PowerShell, Node v26.13.1, npm 11.20.0)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 0 (FALSIFY-00..04)`. Every number below was measured in this session; nothing is estimated.

| Date & Time (IST) | Kiro Mode & Model | Wave / Task | Key Output / Finding | Status |
|---|---|---|---|---|
| 2026-12-02 10:13-11:11 | Kiro IDE Autopilot (Claude Sonnet 5.5) | Wave 0 (FALSIFY-00..04) | Vertical slice proven end to end: AST Worker, `.cpuprofile`, live Pyodide, WebAudio + Radial Sonar + lockstep cursor, `role="treegrid"` + Eyes-Free (`B`), 5-tool stdio MCP. 59 Vitest + 25 Playwright tests green. | Verified |

### Gate commands and results

| Command | Result |
|---|---|
| `npm install --save-exact --ignore-scripts ...` (per workspace), `npx playwright install chromium` | OK (Chromium headless shell `chromium_headless_shell-1255`). `--ignore-scripts` was required on the first install because root `prepare` runs `tsc` before any `src/` exists (TS18003). |
| `git check-ignore .kiro` | exit `1` (`.kiro/` is tracked, not ignored) |
| `npm run build:packages` | exit `0` |
| `npm test` (`pretest` rebuilds packages, then `vitest run`) | exit `0`: 8 files, **59 tests passed** (core 3 files / 32 tests, mcp 1 file / 16 tests, web 4 files / 11 tests) |
| `npm run verify:kiro -- --offline-fallback` | exit `0`: `[verify-kiro PASS] ... (OFFLINE_FALLBACK)`, including the live `@echotrace/core` dist probes (`baseFrequencyHz`, healthy `sine` gain `<= 0.12`, numeric `cue.line`, 3-block `generateBugfixSpec`) |
| `node scripts/verify-kiro.mjs --test-negative-fixture` | exit `2` (as required) |
| `node scripts/verify-kiro.mjs --stop-gate --test-negative-fixture` | exit `0` with STDOUT `{"decision":"block","reason":"..."}` |
| `node scripts/verify-kiro.mjs --session-start` | exit `0`, prints the SessionStart banner |
| `npx playwright test` (webServer builds packages + web, serves `vite preview` on `127.0.0.1:4173`) | exit `0`: **25 passed, 0 failed, 0 skipped, 0 flaky** in 2.2 min |

### Measured metrics (Playwright, headless Chromium 159, production bundle)

| Claim | Measured |
|---|---|
| JS AST Worker, Hunt 1 Run A, cold first run | **22.4 ms** in-Worker (`< 100 ms` required) |
| TypeScript (lazy `typescript` chunk) | cold **673.9 ms** (one-time chunk load), warm **12.1 ms** |
| `while(true)` | halted at `maxSteps`, `totalEvents <= 5000`, `TraceLimitExceeded` frame, 0 Worker restarts |
| Watchdog (uninstrumented regex `/(a+)+$/`) | killed + respawned; click-to-result **2913 ms** (2500 ms watchdog + terminate/respawn + UI), restart count `1`, next run works |
| Network isolation, JS Worker | 12 escape attempts (`fetch`, XHR, WebSocket, EventSource, `importScripts`, `navigator.sendBeacon`, `Function('return fetch')()`, `Function('return this')`, `(()=>{}).constructor`, nested `Worker`, `postMessage`, global `postMessage`) all `blocked`; **0** outbound requests |
| Pyodide (live, jsDelivr `v314.0.8` ESM) | pill reached `Ready`; timebox started 10:32:54 IST, live spike green by about 10:57 IST (**about 25 of 90 min used**) |
| Python `def loop(n): return loop(n+1); loop(0)` | halted by the tracer at **997 steps** (CPython `RecursionError` fires before 5000 steps, mapped to a terminal `TraceLimitExceeded` frame at depth 997), 190 ms wall |
| Python `while True: pass`, and `except Exception` loop | halted at `<= 5000` steps in `< 2500 ms`; `except Exception` cannot swallow the halt (`EchoTraceLimitError` derives from `BaseException`) |
| Python import blocking | `urllib.request`, `http.client`, `socket`, `js`, `pyodide_js`, `pyodide.http` blocked via both `import` and `importlib.import_module`; **0** outbound requests after Run |
| Python watchdog (`sum(range(10**10))`, no trace events) | terminated + respawned, restart count `1`, Pyodide re-warmed to `Ready`, next run works |
| CDN unreachable (route aborted) | pill `Python Engine: Offline`, Python option disabled, JS/TS tracing 100% live |
| Rendered levels (OfflineAudioContext, mono downmix) | healthy peak **0.024** (`<= 0.12`), hotspot peak **0.217** (rms 0.022 vs 0.0026 healthy), halt chime peak **0.274**; panning is additive (mono peak `> 0.8 x` per-channel peak) |
| Cursor lockstep (audio clock) | emit lag `<= 6.3 ms`, DOM-commit lag `<= 6.3 ms` over 8 cues (limit `32 ms`); active line, sonar sector and `aria-activedescendant` row all changed during playback |
| A/B diff | Run A, then **300 ms** gap (`300 <= gap < 340` asserted), then Run B; editor switches to Run B source; summary shows `hotspots N -> 0` |
| Sonar | spectrum bars driven by `AnalyserNode`: 0 pixels idle, `> 20` during playback, 0 while Mute All (`M`) |
| 20 rapid steps (20 keydowns, 100 ms apart, 2157 ms) | **2** polite live-region updates (limit 2), final text matches the last row, spacing `>= 170 ms` |
| Speech | `speechSynthesis.speak` called **0** times by default; after opt-in (`S`) every `speak` is preceded by `cancel`; `M` stops speech |
| axe (`@axe-core/playwright`, wcag2a/2aa/21a/21aa/22aa + best-practice) | **0** critical/serious in 5 states: landing, active trace, Eyes-Free (`B`), `TraceLimitExceeded`, `S`+`M` muted |
| `prefers-reduced-motion` | sonar redraws at `<= 4 Hz` (4..10 canvas clears in 2 s), no sweep |
| MCP `trace-sonifier` (spawned `dist/index.js`) | `initialize` returns `protocolVersion`/`capabilities`/`serverInfo`; **0 stdout bytes** after `notifications/initialized` and another notification; `tools/list` = 5 tools with `type: "object"` schemas; all 5 tools return real results; oversize / `maxSteps 5001` / `timeoutMs 2501` / syntax error / `python` / `stacklog` return `isError: true`; garbage line gets `-32700` and the server stays up |

### Defects and findings caught while building (all fixed unless noted)

1. **`typescript@7` has no JS API.** `latest` is the native Go port and `transpileModule` is `undefined`. Pinned `typescript@6.0.3` (exact) in root and `@echotrace/core`. (Wave 1 note: revisit when a TS 7 JS API ships.)
2. **TS re-printing shifts line numbers** (blank lines dropped, `for` bodies reflowed), which would break `cue.line`. Fixed with a TS source map (`sourceMap: true`) and a small VLQ decoder (`decodeLineMap`); tested (`total` at line 5, `add` at line 1, loop tick at line 7). This resolves risk 8 from the plan, which no longer needs to wait for T1.1.
3. **Empty-block instrumentation bug** (`() => {}`): the open and close edits landed on the same offset and sorted wrongly, producing `SyntaxError: Unexpected token 'catch'`. Caught by the Playwright hostile-code test, fixed with edit groups, regression test added.
4. **Deep recursion overflowed structured clone** (`Maximum call stack size exceeded` on `postMessage` of a ~1000-deep nested tree) and `JSON.stringify` (5000-deep in the MCP). Fixes: Workers now post the flat `events` array and the main thread rebuilds the tree with `analyzeEvents`; the nested tree is capped at `MAX_TREE_DEPTH = 256` with deeper frames folded into the capped ancestor (`elidedFrames`), while `maxDepth` still reports the true peak. Tests in core, MCP and e2e.
5. **Python `RecursionError` path recorded no terminal frame**: CPython raises it while calling the trace function, which disables tracing before an `exception` event arrives, so the run looked healthy (`Traced 997 steps ... No hotspots`). Fixed by recording the `limit` event in the `except RecursionError` branch from the last known frame.
6. **Cross-realm error de-duplication** in the vm sandbox: the same error was recorded on both the inner frame and `<main>`. `Tracer.thr` now de-duplicates by identity or by detail until the next enter/tick.
7. **MCP union schemas** serialized to a bare `anyOf` (no top-level `type`). `tools/list` now adds `type: "object"` for MCP client compatibility.
8. **Watchdog test needs events that produce no trace events**: instrumented loops halt at 5000 steps first, so the proof uses native work (regex backtracking, `sum(range(10**10))`) instead of a test-only hook.
9. **Network assertion too broad**: the first run counted Pyodide's legitimate warm-up downloads. The test now waits for the pill to settle, then measures only requests made after Run.
10. **Keyboard-burst test clamped at the last row** (Hunt 1 Run A only has 8 visible rows), so some keystrokes produced no announcement and the debounce window expired mid-burst. The burst now alternates Down/Up so every keystroke moves a row.

### Decisions, deviations and residual risks (honest list)

- **Tree rewriting** uses text splicing at Acorn node offsets (no code generator, line numbers preserved) instead of the `estree-walker` printing approach named in `architecture.md`.
- **Hotspot threshold** uses `loopTicks >= 8` (architecture doc) although `AGENTS.md`/skills said `> 8`. *Resolved in Wave 1: `>= 8` is canonical; `AGENTS.md` and `echotrace-sonar` now match the code and PBT-03.*
- **Python recursion halts at about 997 steps**, not 5000, because CPython's recursion limit comes first. The `maxSteps`/`timeoutMs` guard is still verified by `while True: pass` and the `except Exception` loop.
- **Residual JS Worker risk:** `import()` is rejected statically, but an obfuscated `Function('return import(...)')` is not blocked; a CSP header (`script-src` without remote hosts for the JS Worker) is the real fix and belongs in Wave 4 deployment.
- **MCP sandbox** is `node:vm` with `codeGeneration: {strings: false}` and primitive-only host bridge (a probe confirmed `this.constructor.constructor('return process')()` and `__et.enter.constructor(...)` are blocked). It is not an OS-level sandbox, so it is meant for the user's own code.
- **Deferred as agreed:** `python` and `stacklog` MCP languages return explicit `isError: true`; Chrome Trace JSON import returns a clear `ProfileParseError` (T1.1/T2.1).
- **Audio not yet auditioned on real hardware:** healthy-pluck peak is `0.024` (soft by design). Mono laptop-speaker legibility and the `ffmpeg -ac 1` check are still a Wave 4 manual step; Wave 0 only proves levels and structure in an `OfflineAudioContext`.
- **Diagnostics hook:** `window.__echotrace` (cursor log, offline render) exists only when the URL has `?e2e=1`; it only measures the real engine, it does not change behaviour.
- **Playwright runs headless Chromium (no real audio device)**; cursor lag is measured against the `AudioContext` clock, which advanced normally in this environment.
- **Unrelated working-tree change:** `KIRO_HANDOFF.md` had uncommitted edits before this session and is intentionally not part of the Wave 0 commit.

### Spec & PBT counterexamples (Wave 0)

- `fast-check` found no property counterexamples. Properties exercised: `PBT-01` (bounded termination, 40 runs), `PBT-02` (500 runs), `PBT-03` (healthy restraint + pulse monotonicity), `PBT-05` (light), `PBT-06` (speech queue, 100 runs, `apps/web`), `PBT-07` (profiles of 1..10000 nodes), `PBT-08` (diff + bugfix headings). The defects above were found by example-based and e2e tests, not by property shrinking.

### Hook blocks

- No `PostFileSave`/`PreTaskExec`/`Stop` hook block fired during this session. `verify-kiro` gates were exercised manually: negative fixture exit `2`, stop-gate negative fixture exit `0` + JSON `block`.

### Kiro Crew / MCP loop

- `trace-sonifier` was driven over real stdio by `packages/mcp/test/stdio-handshake.test.ts` (`inspect_trace` -> `sonify_hotspots` -> `compare_traces` -> `export_bugfix_spec`), e.g. Hunt 1 A vs B: hotspots drop to 0 and steps fall. No interactive Kiro Crew agent sessions were run in Wave 0.

### Readiness for Wave 1

- Core already exposes the full API surface that Wave 1 hardens (types, instrumentor, importers, analyzer, diff, sonifier, bugfix spec, ARIA validator, presets). Remaining Wave 1 work: stack-log + Chrome Trace importers, Hunts 2/3 presets, remaining PBTs (`PBT-04` with commented/dead loops at scale, `PBT-09` over generated analyses), and reconciling the hotspot-threshold wording.

---

## Wave 1 Evidence: T1.1 + T1.2, `@echotrace/core` and PBT-01..PBT-09 (`2026-12-02`, ~11:35-12:05 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 1 (T1.1, T1.2)`. Numbers below come from commands run in this session.

| Command | Result |
|---|---|
| `npm run build:packages` | exit `0` |
| `npm run test:pbt` (`vitest run packages/core/test`) | exit `0`: **9 files, 103 tests passed** (baseline before Wave 1: 3 core files / 32 tests) |
| `npm run verify:kiro -- --offline-fallback` | exit `0`: `[verify-kiro PASS] ... (OFFLINE_FALLBACK)` |
| `npm test` (core + mcp + web unit tests) | exit `0`: **14 files, 130 tests passed** (baseline: 8 files / 59 tests) |

### What Wave 1 added to `packages/core`
- `TraceLimits` now carries `maxProfileBytes: 5242880` and `maxTreeNodes: 5000` next to the existing limits (frozen defaults, asserted exactly).
- `importers.ts`: Chrome Trace JSON (`ProfileChunk` samples and `X`/`B`/`E` duration events) replaces the old placeholder error; new `parseStackTraceLog` for Node, Python (including `[Previous line repeated N more times]`), Vitest and Pytest logs. All strict `JSON.parse` / anchored patterns, capped at 1000 lines, 5000 nodes and depth 256.
- `presets.ts`: `ACOUSTIC_BUG_HUNTS` (exactly 3), plus `HUNT3_CPUPROFILE_JSON` generated by `scripts/gen-hunt3.mjs` (`npm run gen:presets`) from `test/fixtures/slow-checkout.cpuprofile`. A drift test and `gen:presets -- --check` guard it, so core imports no `fs`.
- `aria-validator.ts`: a supplied live-region config is enforced (`livePoliteness` must be `polite`, `debounceMs >= 180` and not `NaN`, `cancelsSpeech === true`); omitted fields are skipped.
- `diff.ts`: `stepDeltaPct` is normalized so a tiny negative change cannot produce `-0`.
- New test files: `limits-purity`, `instrumentor-pbt` (PBT-01, PBT-04, loop bound `12 -> 4`), `importers-formats` (PBT-07 for logs and Chrome Trace), `properties` (PBT-02, PBT-03, PBT-05, PBT-09, N+1 threshold, live-region invariants), `presets`, `diff-bugfix` (PBT-08).

### Spec & PBT counterexamples (Wave 1)
- **No product-code counterexample was found by any property.** PBT-01..PBT-09 passed on the first full run against the Wave 0 implementation.
- One real `fast-check` shrink, and it was a test-side artifact: `diff-bugfix.test.ts` "deltas are exact and antisymmetric" failed with counterexample `[0,0]` (`ba.stepDelta` was `-0`, and `toBe(-ab.stepDelta)` uses `Object.is`). The test now compares with `===`. Reasoning about it also showed `stepDeltaPct` can round to `-0` for a very small decrease, so `diff.ts` normalizes it (`+ 0`). That second part is a hardening, not a failure that a property demonstrated.
- Other issues caught by the new tests before they were green (all in test code, not product code): the purity scan matched the word `node:` in TypeScript type annotations (tightened to `import` specifiers only); one expectation assumed a pathological log line must throw, but the parser legitimately accepts it as a frame (the test now asserts only "terminates fast, and the only failure mode is `ProfileParseError`").

### Decisions and honest notes
- **Hotspot threshold reconciled:** `loopTicks >= 8` is canonical (code, PBT-03, architecture doc). `AGENTS.md` and `echotrace-sonar` were corrected.
- **Bugfix heading levels:** `generateBugfixSpec` keeps Kiro's real layout (`## Bug Analysis` with `###` Current / Expected / Unchanged blocks). Tests accept `##` or `###`.
- **MCP:** `stacklog` is still deferred in `packages/mcp` (explicit `isError: true`); wiring the new importers there belongs to Wave 2 (T2.1).
- No `PostFileSave` / `PreTaskExec` / `Stop` hook block fired during this session.

---

## Hunt 3 preset and T3.2 cockpit (`2026-12-02`, ~12:10-12:55 IST)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 3 (T3.2)` plus the Hunt 3 entry from the Wave 1 follow-up.

| Command | Result |
|---|---|
| `npm test` | exit `0`: **15 files, 133 tests passed** |
| `npm run verify:kiro -- --offline-fallback` | exit `0` |
| `npx playwright test` (production bundle, headless Chromium) | exit `0`: **38 passed** (25 from Wave 0 + 4 Hunt 3 + 9 cockpit, 0 skipped) |

### What changed in `apps/web`
- **Hunt 3** is a clickable preset built from `ACOUSTIC_BUG_HUNTS` in `@echotrace/core` (`apps/web/src/presets.ts`). The recorded V8 profile is parsed on the main thread with `parseCpuProfile`, shown read-only, with source-line highlighting off (its line numbers belong to `checkout.cjs`).
- **New components:** `DiffCompareBar` (delta chips, "Playing Run A/B"), `FlameRadar` (`d3-hierarchy` icicle layout, SVG hidden from assistive tech with a text caption, bars select tree rows), `BugfixDrawer` (Radix `Dialog` with `motion` slide-in; preview, copy, download of `bugfix.md`; global B/S/M shortcuts are ignored while it is open).
- **Visual direction:** marine instrument palette (mint = live signal, amber = anomaly, coral = fault), Bricolage Grotesque for the interface and JetBrains Mono for code, both self-hosted via `@fontsource-variable/*` (no external requests). The radial sonar is the one loud element. Listening-mode toggles show state with a hollow ring or filled disc, not color alone.
- **New dependencies (exact pins):** `@radix-ui/react-dialog@1.3.1`, `motion@14.14.0`, `d3-hierarchy@3.1.3`, `@types/d3-hierarchy@3.1.7`, `@fontsource-variable/bricolage-grotesque@5.3.0`, `@fontsource-variable/jetbrains-mono@5.3.0`.

### Defects and findings caught while building
1. **Hunt 3 network assertion** counted Pyodide's legitimate CDN warm-up. The test now measures only requests after the pill settles (same fix as Wave 0 finding 9).
2. **`aria-label` on a bare `<dl>`** has no role to attach to. Wrapped in `role="group"`.
3. **axe sampled the A/B panel mid-fade** (`motion` opacity transition) and reported `color-contrast` on elements that are fine at rest. The test now waits for opacity `1` (or for the exit to finish) before running axe. This was a timing artifact, not a palette defect.
4. **Windows clipboard returns CRLF**, so the copy test compares after normalizing line endings; the markdown itself uses LF.
5. **Screenshot review** found dead space under the editor, a truncated "Dep..." column header, a flame caption that named the `<main>` wrapper, and `===` rendering as a ligature in the editor. All four were fixed (stretch layout, wider column, hotspot-first naming that skips entry frames, `font-variant-ligatures: none`).

### Honest notes
- The `/frontend-design` guidance was applied as a design plan and a screenshot critique. I did not run an automated `/autoplan` pipeline.
- Audio was not auditioned on real hardware in this session; the Wave 4 mono check is still open.
- The A/B comparison is still fixed to Hunt 1 Run A vs Run B.
---

## Wave 2 Evidence: T2.1 + T2.2, `trace-sonifier` stdio MCP + Kiro Gate (`2026-12-02`, ~12:51-13:15 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, MiniMax M2.5, `Wave 2 (T2.1, T2.2)`. Numbers below come from commands run in this session.

| Command | Result |
|---|---|
| `npm run build:packages` | exit `0` |
| `npm test -- packages/mcp/test/stdio-handshake.test.ts` | exit `0`: **16 tests passed** |
| `npm run verify:kiro -- --offline-fallback` | exit `0`: `[verify-kiro PASS] ... (OFFLINE_FALLBACK)` |
| `node scripts/verify-kiro.mjs --test-negative-fixture` | exit `2` (as required) |
| `node scripts/verify-kiro.mjs --stop-gate --test-negative-fixture` | exit `0` with STDOUT `{"decision":"block","reason":"..."}` |

### Live trace-sonifier MCP Loop Test

Ran a real end-to-end test using the MCP tools directly (via `scripts/test-mcp-loop.mjs`):

| Step | Tool | Input | Output |
|---|---|---|---|
| 1 | `initialize` | `protocolVersion: "2024-11-05"` | Returns protocolVersion, capabilities, serverInfo |
| 2 | `inspect_trace` (Run A) | `HUNT1_RUN_A_SOURCE` (N+1 cart lookup) | `totalEvents: 49`, `hotspotCount: 7`, `diagnostic: "Hotspot: priceCart (6 loop ticks) at line 11"` |
| 3 | `inspect_trace` (Run B) | `HUNT1_RUN_B_SOURCE` (patched Map) | `totalEvents: 40`, `hotspotCount: 0`, `diagnostic: "No hotspots"` |
| 4 | `compare_traces` | Run A vs Run B | `stepDelta: -9`, `hotspotDelta: -7` (verified `< 0`) |
| 5 | `export_bugfix_spec` | Run A, `featureSlug: "cart-n-plus-one"` | Contains "Current Behavior", "Expected Behavior", "SHALL CONTINUE TO" |

**Key finding:** The MCP loop proves that patching the N+1 to a Map reduces hotspots from 7 to 0 - this is the core Kiro self-verification workflow.

### What T2.1 Added (`packages/mcp`)
- **schemas.ts**: Strict Zod schemas with bounds:
  - `maxSourceBytes: 131072` for code languages (typescript/javascript/python)
  - `maxProfileBytes: 5242880` for cpuprofile/stacklog
  - `maxSteps: 5000`, `timeoutMs: 2500`
- **tools.ts**: All 5 tools calling `@echotrace/core` directly (zero hardcoded mock data):
  1. `inspect_trace` - real AST instrumentation via Node vm
  2. `sonify_hotspots` - deterministic anomaly-first schedule
  3. `check_aria_invariants` - WAI-ARIA treegrid validation
  4. `compare_traces` - before/after diff engine
  5. `export_bugfix_spec` - Kiro 3-block bugfix.md generator
- **index.ts**: Strict JSON-RPC 2.0 stdio:
  - `initialize` returns protocolVersion, capabilities, serverInfo
  - Notifications WITHOUT "id" emit 0 bytes to stdout
  - All diagnostics logged to stderr

### What T2.2 Added (`scripts/verify-kiro.mjs`)
- Full schema + manifest validation
- Live `@echotrace/core` invariant checks:
  - `baseFrequencyHz(6) > baseFrequencyHz(1)` (pitch monotonicity)
  - Healthy shallow frame gain <= 0.12, sine timbre
  - SonificationCue exposes numeric `line`
  - `generateBugfixSpec` emits 3-block Kiro format
- `--offline-fallback` flag for CI without Python
- `--stop-gate` flag for Stop hook (exits 0 with JSON block)

### Spec & PBT Verification
- All 16 MCP stdio handshake tests pass (includes Zod rejection, syntax errors, bounds enforcement)
- Kiro gate passes all checks including live core invariant probes
- Negative fixture correctly exits 2 (pre-task/CLI) and 0 with JSON block (stop-gate)

### Kiro Self-Verification Loop Complete
The trace-sonifier MCP now supports the full Kiro workflow:
1. User runs `inspect_trace` on buggy code (Run A)
2. User runs `inspect_trace` on fixed code (Run B)
3. User calls `compare_traces` to prove improvement (`hotspotDelta < 0`)
4. User calls `export_bugfix_spec` to generate a Kiro-formatted bugfix document
5. All outputs are deterministic and verified by the gate

This completes the load-bearing Kiro toolchain for Kiroween submission.

---

## Wave 3a Evidence: T3.1, isolated Workers, watchdog, ProfileDropzone and the 3 Bug Hunts (`2026-12-02`, ~13:30-14:10 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 3 (T3.1)`, `/echotrace-profiler` conventions. Numbers below come from commands run in this session.

| Command | Result |
|---|---|
| `npx tsc -p apps/web/tsconfig.json` | exit `0` |
| `npm run build --workspace=@echotrace/web` | exit `0`; emits `js-tracer.worker-*.js` and `pyodide-tracer.worker-*.js` chunks (Vite `?worker`) |
| `npm test` | exit `0`: **18 files, 174 tests passed** |
| `npm run test:e2e` (production bundle, headless Chromium, live jsDelivr CDN) | exit `0`: **54 passed** (38 before this task + 12 dropzone + 4 editor/culprit) |
| `npm run verify:kiro -- --offline-fallback` | exit `0` |

### What changed in `apps/web`
- **Pill (`REQ-02.1`):** `PyodideStatusPill` shows `Python Engine: Warming X%` (stage percentages 20 / 70 / 100 posted by `pyodide-tracer.worker.ts`), `Python Engine: Ready`, and `Python Engine: Offline (JS/TS + .cpuprofile Active)`. `data-state` and `data-progress` are exposed for tests.
- **`?worker` bundling:** workers are created in `workers/tracer-pool.ts`. `worker-manager.ts` stays free of `?worker` imports so `GuardedWorker` is unit-testable in Node.
- **Pyodide poison list:** `sys_tracer.py` now sets `sys.modules` to `None` for `urllib`, `urllib.request`, `http`, `socket`, `js` and `pyodide_js` explicitly, on top of the import guard.
- **Ingestion (`REQ-06.1`):** `ingest.ts` classifies dropped or pasted text as `cpuprofile`, `chrometrace` or `stacklog`, checks the 5 MiB limit in bytes, and parses through `@echotrace/core` on the main thread. It never throws; failures become an `role="alert"` banner. `ProfileDropzone.tsx` supports drag-drop, paste (on the box and anywhere outside an editable field) and a keyboard file picker. Files over 5 MiB are rejected before they are read.
- **Editor:** `Ctrl+Enter` (or `Cmd+Enter`) runs the trace; the culprit line is marked with a hatch pattern, a double bar and a `Culprit: line N` chip, and is hidden in Eyes-Free mode or when the editor text no longer matches the run.
- **Tests added:** `worker-manager.test.ts` (fake Worker + fake timers: the 2500 ms timer fires at exactly 2500 ms, terminate, respawn, synthetic `TraceLimitExceeded`, stale reply ignored, Python re-warm), `ingest.test.ts` (>1 MB profile, 5 MiB boundary, Chrome Trace shapes, Node/Python/Vitest/Pytest logs, malformed input), `pill.test.ts`, `tests/e2e/dropzone.spec.ts`, and four `Ctrl+Enter` / culprit / `while (true)` e2e cases.

### Defects and findings caught while building
1. **Encoding damage from my own edit tooling.** Editing files with PowerShell `Get-Content -Raw` / `Set-Content -Encoding utf8` added a UTF-8 BOM to five files and turned `…` into `â€¦` in `App.tsx`. Caught from `git diff` output before any test ran; repaired with a byte-safe Node script, and later edits used `str_replace` or Node scripts that assert exactly one match.
2. **Test data error, not a product bug:** a generated 9000-node profile lost its hot `findProduct` frame. `parseCpuProfile` caps the tree at 5000 nodes breadth-first, so a very wide, shallow profile can drop a hot frame that sits deeper than the cut. The unit and e2e tests now use a 4000-node profile (>1 MB, within the cap) for the hotspot assertion, and a separate test asserts the cap and the `truncated at 5000` summary for the 9000-node case. **Open item for `@echotrace/core`:** consider ranking nodes by sample share before capping so the dominant frame always survives.
3. **Vitest log frames are anonymous.** `❯ file:line` frames carry no function name, so the parser names them `(anonymous)`. My first expectation was wrong; the test now asserts on `runTest`.
4. **Sandbox review:** the planned extra hardening (neutralizing `Function.prototype.constructor`, an AST guard for `import()`) was not needed. The committed e2e probes already prove `Function('return this')()` and `(() => {}).constructor(...)` only reach a global with `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `importScripts`, `navigator`, `postMessage` and `close` removed, and `instrumentSource` already rejects dynamic `import()`. All of those probes pass with 0 outbound requests.

### Honest notes
- The "JS run under 100 ms" check is the existing e2e assertion on the worker-reported time; this session did not record the numeric value, so none is quoted here.
- The 2500 ms watchdog is pinned in the unit test with fake timers and exercised end to end by the `stress-regex` and Python `sum(range(10**10))` specs (wall time between 2400 and 5000 ms). `while (true) {}` never reaches the watchdog: the 5000-step guard halts it first, and the e2e asserts wall time `<= 2500 ms` with no watchdog kill.
- Playwright drag-drop and paste are simulated by dispatching `DragEvent` and `ClipboardEvent` with a `DataTransfer`; they were not exercised with a real OS drag.

---

## Wave 3b closeout: runtime voice cap, analyser-after-master, speech wording (`2026-12-02`, ~14:15-14:35 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 3 (T3.2)` closeout. T3.2 was already checked `[x]` in `tasks.md` and stays checked. The UI was not redesigned and `/autoplan` was not run, by decision.

| Command | Result |
|---|---|
| `npm test` (baseline, before changes) | exit `0`: 18 files, 174 tests |
| `npm test` (after) | exit `0`: **19 files, 194 tests** (20 new in `apps/web/test/voice-cap.test.ts`) |
| `npm run build` | exit `0` |
| `npm run verify:kiro -- --offline-fallback` | exit `0` |
| `npm run test:e2e` (production bundle, headless Chromium, live CDN) | exit `0`: **54 passed** |

### Defect found and fixed: the 3-voice cap was only a core estimate
- `packages/core/src/sonifier.ts` caps *cue* overlap (`MAX_POLYPHONY = 3`, `computeMaxOverlap`), but `scheduleCues` in `webaudio-engine.ts` created one oscillator per *pulse* with no check, and `AudioEngine.playCue` stacked a keyboard earcon on top of a running schedule. Nothing at runtime stopped a burst of overlapping sawtooth pulses from exceeding 3 oscillators.
- **Fix (`apps/web/src/audio/webaudio-engine.ts`):** a pure `planVoices()` admits every voice (each pulse, each single cue, each earcon). Voices are admitted by priority (halt chime, then sawtooth, then sine/triangle), then start time, then request order, and one is dropped if it would push the simultaneous count above `MAX_VOICES = 3` for any instant of its life (the `osc.stop` tail of `0.02 s` counts). A shared `VoiceLedger` lets `play()` and `playCue()` share the cap; `stop()` frees the session's voices. `engine.voiceStats` reports `{ scheduled, dropped, peak }`.
- **Design choice:** voices that are already scheduled are never preempted or shortened (shortening a running envelope would click). The consequence: while a session already holds 3 voices, even a halt-chime earcon from the keyboard is dropped. The app only calls `playCue` when nothing is playing.
- **Tests (`voice-cap.test.ts`):** 5 simultaneous pulses keep 3; a sawtooth evicts a sine; a halt chime survives lower-priority voices; ties keep the voice already playing; same-instant starts are deterministic; touching voices do not overlap; ledger occupancy; two `fast-check` properties (300 and 200 runs: peak <= 3 against an independent overlap oracle, and deterministic output); a fake `BaseAudioContext` that records every real oscillator `start`/`stop` for a dense synthetic burst, for the real traced Hunt 1 Run A, Run B and the A/B diff schedule, and for `playCue` spam and `playCue` during `play()`.
- **Mutation check:** with the admission test forced to `true`, 13 of the 20 tests fail; reverted and re-run green.
- **Measured on the real Hunt 1 schedules (from the test log):** Run A `8 cues -> 36 voices, 0 dropped, peak 1`; Run B `14 cues -> 14 voices, 0 dropped, peak 1`; A/B `22 cues -> 50 voices, 0 dropped, peak 1`. The real schedules are sequential, so the cap is a safety net that today changes nothing audible for the bundled hunts. It bites on dense synthetic bursts and on earcon spam.

### Decisions recorded
- **Analyser stays after master (`master -> analyser -> destination`).** Mute All ramps `masterGainNode` to 0, so the `AnalyserNode` really sees silence and the radar flattens with no fake `muted` flag in the canvas. `architecture.md` §3.4 was contradictory (analyser listed before master); it now describes the implemented chain (`Oscillator -> envelope Gain -> StereoPanner -> lowpass 2400 Hz -> DynamicsCompressor -> master Gain -> AnalyserNode (fftSize 1024) -> destination`). A unit test pins the connections, and the existing e2e checks that the radar flattens under Mute.
- **Speech stays opt-in.** It starts Off (Earcons Only); `S` toggles Speech On/Off, so it never collides with NVDA or VoiceOver. Only wording changed (`architecture.md`, `requirements.md` REQ-04.2, `.kiro/steering/aria-audio-rules.md`). Button text and ids are unchanged because `a11y.spec.ts` matches them. Older wording ("Mute Speech / Earcons Only") remains in `docs/product/PRD.md`, `docs/go-to-market/pitch-and-demo.md` and `docs/ideation/red-team-report.md` as historical or pitch text; it was not edited.

### Honest notes
- Audio has still not been auditioned on real mono laptop speakers; the Wave 4 mono check is open.
- `/frontend-design` was not re-run and `/autoplan` was not run in this closeout.
- No `PostFileSave` / `PreTaskExec` / `Stop` hook block fired during this session.

---

## Wave 4a Evidence: T4.1, full E2E + axe-core audit and clean-room build (`2026-12-02`, ~14:30-15:30 IST, Windows / PowerShell, Node v26.13.1)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 4 (T4.1)`. Every number below was measured in this session from the commands and the Playwright JSON report (`test-results/final-report.json`); nothing is estimated. **Network is required:** `npm ci` and the live-jsDelivr Pyodide tests (Python halting, Python import blocking, `Warming -> Ready`) need internet. The 0-skipped result holds only with network access.

### Clean-room gate results

Steps run in order after deleting `packages/core/dist`, `packages/mcp/dist` and `apps/web/dist` (nothing was serving port 4173):

| Command | Result |
|---|---|
| `npm ci` | exit `0`: 92 packages added, 0 vulnerabilities (the `prepare` script rebuilt `packages/*/dist`) |
| `npm test` | exit `0`: **20 files, 201 tests passed** (baseline before T4.1: 19 files, 194 tests; +7 = 6 sibling-folding tests in core, 1 folded-set keyboard test in web) |
| `npm run verify:kiro -- --offline-fallback` | exit `0`: `[verify-kiro PASS] ... (OFFLINE_FALLBACK)` |
| `npm run build` | exit `0` |
| `npx playwright test` (`CI=1`, production bundle, headless Chromium, live CDN) | exit `0`: **76 passed, 0 failed, 0 skipped, 0 flaky** in 306.8 s (baseline: 54 passed; +21 AC-mapped tests in `tests/e2e/acceptance.spec.ts`, +1 axe state for the folded profile) |
| `node scripts/verify-kiro.mjs --test-negative-fixture` | exit `2` (as required) |
| `node scripts/verify-kiro.mjs --stop-gate --test-negative-fixture` | exit `0`, STDOUT parsed as JSON: `decision = "block"` with a `reason` |
| Checklist scan (`eval(` anywhere, `new Function(` outside the Worker, exactly 1 in the Worker) | exit `0` |

### Acceptance criteria, measured (from `tests/e2e/acceptance.spec.ts`)

| AC | Measured |
|---|---|
| AC-001 | fresh-context FCP **160 ms** (limit 2000); Hunt 1 Run A in-Worker **7 ms** (limit 100; wall 11 ms), run completed while the pill was still `Warming`, then `Ready` |
| AC-002 | loop bound 12 / 8 / 4: steps **40 / 28 / 16** (equal 12-step deltas, so exactly linear), flame total **26 / 18 / 10**, `crunch` loop ticks 12 / 8 / 4, hotspot at 12 and 8 only (`loopTicks >= 8`), 0 hotspots at 4. Commented-out and never-called loops: 0 ticks on every row |
| AC-003 | `while (true) {}`: **5000** steps, click-to-result **76 ms** (in-run 14 ms), `TraceLimitExceeded` banner + tree frame, watchdog not used, 0 restarts, UI timer latency about 0 ms, next run works and typing works. Python `loop(n+1)`: 997 steps, 191 ms; Python `while True: pass`: 2500 steps, 144 ms |
| AC-004 | 10 JS escape attempts (`fetch`, XHR, WebSocket, EventSource, `importScripts`, `sendBeacon`, `Function('return this').fetch`, `window`, `document`, `localStorage`) all blocked; 0 outbound requests; no window, title or storage mutation. Python: `import js` / `js.alert` and `urllib.request` blocked, 0 `alert` calls, 0 outbound requests. `eval(`: 0 occurrences in `apps/web/src`; `new Function(`: exactly 1, in `workers/js-tracer.worker.ts` |
| AC-006 / REQ-03.5 | radar spectrum pixels: 0 idle, **1661** playing, **0** under Mute (`M`). Highlighted line, active treegrid row and the cue line agreed on every sample; cursor lag emit `<= 10.7 ms`, DOM commit `<= 16.3 ms` over 8 cues (limit 32 ms) |
| AC-007 | whole flow by keyboard (`Ctrl+Enter`, `Arrow*`, `Alt+Arrow*`, `Home/End`, `Enter`, `Space`) with **0** mouse/pointer events counted |
| AC-008 | 20 keydowns in 1809 ms gave **1** polite update (limit 2, spacing `>= 170 ms`), 0 `assertive`/`alert` regions. Speech: 0 `speak` calls by default; after `S` every `speak` is preceded by `cancel`; `M` silences it |
| AC-019 | `B`: curtain visible, source `inert`, no highlight; `Home`, `Alt+ArrowDown` landed on `priceCart` line 11 with the live text `priceCart, line 11, N steps, N loop ticks, hotspot`; `B` lifted: highlight on line 11, equal to the focused row's line |
| AC-017 | Run A vs Run B: steps **49 -> 40 (-9, -18.4%)**, hotspots **7 -> 0**, A cues before B cues |
| AC-018 | **1,471,997-byte** `.cpuprofile` (4000 nodes, 80,000 samples) pasted: hotspot `findProduct` row painted in **72.8 ms** in the full run, and **71.6-82.8 ms across 5 cold repeats** (limit 200 ms), **104 rows mounted** instead of about 4000 |
| AC-020 | `bugfix.md`: 1081 chars, blocks in order `Current Behavior (Defect)` / `Expected Behavior (Correct)` / `Unchanged Behavior (Regression Prevention)` with `SHALL CONTINUE TO` below the third, quotes `priceCart`, line 11 and `49 steps overall`; the downloaded file equals the preview |
| AC-009 | `@axe-core/playwright` (wcag2a/2aa/21a/21aa/22aa + best-practice): **0** critical/serious in landing, active hotspot trace, Eyes-Free (`B`), `TraceLimitExceeded`, `S`+`M` muted, plus the folded large-profile state with the fold row focused |

### Defects and findings caught while building

1. **AC-018: a large profile hid its own top hotspot.** `adopt()` collapsed every trace over 400 nodes, so a 4000-node profile showed one `(root)` row and the culprit was not a row, not reachable with `Alt+ArrowDown`, and not highlighted in the tree. Measurements: collapsed root 76 ms cold (about 21 ms warm) but no hotspot row; expanding everything 864 ms; expanding only the path to the culprit (`pathToCulprit`) plus `content-visibility` rows still 205-215 ms cold, because `(root)` has about 3,997 direct children that React mounted. The 200 ms budget was not loosened.
2. **Fix, in `@echotrace/core` and the treegrid:** `buildTreeGridRows(roots, expanded, options)` now accepts `maxVisibleChildren` (`SIBLING_FOLD_LIMIT = 100`), `pinnedIds` (the active row) and `unfoldedParents`. A parent with more children shows its hottest ones (hotspot, then loop ticks, then self steps), every expanded child and the active row, in call order, and one collapsed `+ K remaining frames` row (`aria-expanded="false"`). Shown rows keep their real `aria-posinset` of the real `aria-setsize`. `Enter`, `Space`, `ArrowRight` or a click opens the fold (focus moves to the first revealed frame; opening all 3,900 rows is the user's explicit choice). The default call (no options) is unchanged, so `checkAriaInvariants` and PBT-05 still validate the full tree. `TraceTreeGrid` announces the fold row through the existing polite region.
3. **Compliance checklist conflict:** `docs/submission/compliance-checklist.md` failed on any `new Function(` in `apps/web/src/`, but the sandboxed JS tracer Worker legitimately has one. The scan now forbids `eval(` everywhere, forbids `new Function(` everywhere except `workers/js-tracer.worker.ts`, and requires exactly one there. The same rule is enforced by `apps/web/test/no-eval.test.ts` and by the AC-004 test.
4. Test-side slips, fixed in the tests (no assertion weakened): a regex that assumed `3,9xx` hidden frames (actual 3,897), and a regex that forgot the DOM id prefix `tg-row-`. A first attempt to patch files through a PowerShell 5 script failed on `-Encoding utf8NoBOM` before writing anything; the files were then written with the editor tool, so no BOM or encoding damage.
5. No property counterexample and no `PostFileSave` / `PreTaskExec` / `Stop` hook block fired this session.

### Decisions and honest notes

- `/autoplan` was not run and the UI was not redesigned; front-end code changed only for the AC-018 defect (`App.tsx`, `TraceTreeGrid.tsx`, `styles.css`).
- The fold limit of 100 is a heuristic. A frame hidden inside a fold is not reachable by `Alt+ArrowDown` until the fold is opened; hotspots rank first, so hot frames are shown before cold ones.
- The fold row sets `aria-posinset` equal to `aria-setsize` as a stand-in for the hidden tail of the set; this passes axe and the structural checks, but it has not been tried with NVDA or VoiceOver.
- **Audio still not auditioned on real mono laptop speakers.** The Wave 4 mono check (`ffmpeg -ac 1`) remains a manual step for T4.2.
- Playwright runs headless Chromium without a real audio device; cursor lag is measured against the `AudioContext` clock.
- `KIRO_HANDOFF.md` had no uncommitted edits at the start of this session (`git status` was clean), so nothing from it was left out of the T4.1 commit. It still describes the Wave 0 starting state ("zero product source files pre-scaffolded") and should be refreshed before the T4.2 submission.

---

## Wave 4b Evidence: remaining PRD gaps, CSP, and Cloudflare Pages deploy (`2026-12-02`, ~16:00-17:00 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `Wave 4 (T4.2 deploy part)`. T4.2 stays unchecked: the GitHub push, real mono listening test, demo video and Devpost submission are not done. All numbers below were measured in this session.

### Gate results (final code)

| Command | Result |
|---|---|
| `npm test` | exit `0`: **20 files, 202 tests passed** (201 before this wave; the MCP suite replaced one test with two) |
| `npm run verify:kiro -- --offline-fallback` | exit `0` |
| `node scripts/verify-kiro.mjs --test-negative-fixture` / `--stop-gate --test-negative-fixture` | exit `2` / exit `0` with JSON `decision: "block"` |
| `npx playwright test` (`CI=1`, served with the real `_headers` CSP, live CDN) | **80 passed, 0 skipped, 0 flaky** in 452 s (was 76 before this wave: +1 previous-run compare, +3 CSP/headers tests). |
| `node scripts/smoke-live.mjs https://echotrace-7yf.pages.dev` | **14 of 14 checks passed** against the deployed site |

One earlier full run in this session had **1 failure**: the existing `20 rapid steps in 2 s` test measured a 6305 ms burst against its `< 6000 ms` guard, because the page's timer loop stalled while the machine was busy. It passed 8 of 8 when repeated alone and the next full run passed everything, so it is recorded as CPU contention, not a logic regression. Under that same load the `> 1 MB` profile render took **195.9 ms** (limit 200 ms) instead of the usual 72-83 ms, so the AC-018 margin is thin on a loaded machine.

### PRD gaps closed

1. **FR-013, previous run vs current edit:** every successful code run is saved automatically. `Compare previous run vs current` (`#compare-previous-button`, disabled until two runs exist) plays the earlier run (A), a 300 ms gap, then the latest run (B), with the same delta chips. Measured: loop bound 12 then 4 gave `Steps 40 -> 16 (-24, -60%); hotspots 1 -> 0`, with a 300-340 ms gap between the runs, ending on the edited source. The existing `Compare Run A vs Run B` button is unchanged.
2. **FR-010, MCP inputs:** `inspect_trace` (and so `sonify_hotspots`, `compare_traces`, `export_bugfix_spec`) now parses `stacklog` (Node, Python, Vitest, Pytest logs) and the new `chrometrace` language with the real core importers. Live Python tracing over MCP still returns an explicit `isError` that points to `stacklog`, because `sys.settrace` runs only in the browser Pyodide Worker. Tested over real stdio.
3. **Sandbox residual risk (CSP):** `apps/web/public/_headers` ships one least-privilege `Content-Security-Policy` per path: the page (`script-src 'self'`, no eval, `frame-ancestors 'none'`), the JS tracer Worker (`script-src 'self' 'unsafe-eval'`, `connect-src 'none'`, `worker-src 'none'`) and the Python Worker (only `https://cdn.jsdelivr.net`, `'wasm-unsafe-eval'`). With the Worker CSP in place, `Function('return import("...")')` from user code makes **0** network hits. With the headers removed, the same probe made **1** hit, so the test is sensitive. On the live site the browser reported `blockedReason=csp` for it.
4. **FR-009 wording:** unchanged on purpose. Speech stays opt-in (`S` toggles), documented in the Wave 3b section.

### Defects and findings caught while building

1. **The live smoke test found a CSP bug that the local tests could not.** Vite inlines the smallest font subsets as `data:` URIs, so `font-src 'self'` blocked them on the deployed site (browser console: `Loading the font 'data:font/woff2...' violates the Content Security Policy`). Fixed with `font-src 'self' data:`. A new test (`the app itself triggers 0 CSP violations`) fails with the old header (checked by putting it back temporarily) and passes with the fix.
2. **`vite preview` ignores `_headers`**, so the old Playwright server was not testing the shipped CSP. Playwright now serves `apps/web/dist` through `scripts/serve-dist.mjs`, which applies the same `_headers` file (including Cloudflare's rule of joining the values of matching rules), so all 80 tests run under the real CSP. All 76 earlier tests passed unchanged under it, including live Pyodide.
3. The live smoke script first counted a CSP-blocked request as an escape. It now treats a request the browser fails with `csp` as blocked, and fails only if a request actually leaves.
4. Test-side slips, fixed without weakening anything: `'wasm-unsafe-eval'` contains the text `unsafe-eval`, and `page.evaluate()` runs over DevTools so it bypasses CSP (the page test now injects a real inline script and expects a `script-src-elem` violation).
5. A PowerShell edit of `README.md` wrote two NUL characters (`` `0 `` is an escape in double quotes). They were found because the editor tool refused the file, removed, and the README was re-checked: 0 NUL characters.

### Cloudflare Pages deploy

- Project `echotrace`, direct upload with `wrangler pages deploy apps/web/dist` (no GitHub integration). The name `echotrace.pages.dev` was taken, so the URL is **https://echotrace-7yf.pages.dev**. Redeploy with `npm run deploy:pages`; check with `npm run smoke:live -- <url>`.
- Live measurements: FCP **444 ms** (fresh context; 752 ms on the first deploy), Hunt 1 in-Worker **14 ms**, `while (true)` halted at **5000** steps, Python spiral halted at **997** steps, `Warming -> Ready` reached through the CSP, axe **0** critical/serious, 0 CSP violations in the console, and only the app origin and `cdn.jsdelivr.net` were contacted.

### Still open (T4.2)

- `origin/main` is at the T4.1 commit (`c47a096`); the Wave 4b commit is local until it is pushed (`git push origin main`).
- The audio has not been auditioned on real mono speakers (`ffmpeg -ac 1`).
- Demo video (`<= 3:00`, mono) and the Devpost submission, `>= 3 h` before Fri Dec 4, 2:00 PM PST.
- The `Cross-Origin-Opener-Policy: same-origin` header is set; nothing in the app needs cross-origin popups, but it is worth knowing if you later embed the site.

---

## Wave 4c Evidence: story-driven redesign of the whole UI (`2026-12-02`, ~18:00-20:00 IST, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5, `/frontend-design` + `/frontend-a11y` + `/frontend-ship` conventions. The previous UI was one dark dashboard; the brief was a page a non-technical visitor understands in one scroll. Design language is written down in [`DESIGN.md`](../DESIGN.md). Every number below was measured in this session.

### What was built

- **Order of the page:** hero (what it is, one button that plays a real bug then its fix), What it does (four sounds laid out as audio lanes), Who it is for, How it works (pinned step list with three pictures), Try it (the live console, now with three story cards, a "What am I looking at?" legend and a 3-step guide), keyboard map + numbers + formats ribbon, FAQ, footer.
- **Look:** "sonar night". Indigo night bands and cool fog bands alternate, separated by a drifting sine edge. Display type is Anybody (variable width), body is Instrument Sans, code is JetBrains Mono, all self-hosted. Palette: periwinkle for calm, orange for the anomaly and the main action, rose only for faults.
- **Motion (all from one idea, the ping):** the hero headline is a variable-width typeface whose width follows the real analyser level; a canvas radar with a sweeping beam, pings and labelled blips; a magnetic hero button; pointer-follow spotlight on lanes and rows; sticky step story driven by scroll position; count-up numbers; a marquee of formats; a light sliding along the console edge; a Ctrl+K command palette (cmdk in a Radix dialog); Radix accordions for the FAQ and the legend. Reveals move elements but never fade text, and everything ambient stops for reduced motion.
- **Libraries added (exact pins):** `lucide-react@1.86.0`, `@radix-ui/react-accordion@1.3.1`, `cmdk@1.1.1`, `@fontsource-variable/anybody@5.3.0`, `@fontsource-variable/instrument-sans@5.3.0`; reused `motion` and `@radix-ui/react-dialog`; removed `@fontsource-variable/bricolage-grotesque`. The patterns from Aceternity UI, Magic UI, React Bits, Raycast and the ElevenLabs DESIGN.md were re-implemented in plain CSS + Motion rather than copied (those kits are Tailwind-based and the best blocks are paid). `superdesign.dev/library` and the Magic UI component pages render client-side, so my fetch tool saw only their metadata; the references actually read were the ElevenLabs and Raycast DESIGN.md files, the Aceternity component list, React Bits, Motion's scroll docs and the awesome-design-md index.
- **Contracts kept:** every id and test id the 80 earlier tests use is unchanged. Two deliberate edits to tests: the radar spectrum colour constant (now `#b8ffe0`) and the self-hosted font names.

### Results

| Check | Result |
|---|---|
| `npm test` | exit `0`: 20 files, **202 tests** |
| `npx playwright test` (`CI=1`, shipped CSP, live CDN) | **94 passed, 0 skipped, 0 flaky** in 401.6 s (80 before + **14 new** in `tests/e2e/landing.spec.ts`) |
| New spec covers | single `h1`, no skipped heading levels, three landmarks; skip link is the first Tab stop; nav links move focus; stats readable by assistive tech; Ctrl+K palette (filter, run, jump, Escape, axe); hero "Hear a bug, then its fix" with `--amp > 0` and the slow/fixed captions; each "Hear it" button; FAQ and legend by keyboard; story cards; reduced motion (0 running animations); axe at desktop and 390 px with 0 horizontal overflow; phone menu |
| `verify:kiro --offline-fallback` | exit `0` |
| Bundle | JS 699.5 kB (224.6 kB gzip), CSS 38.1 kB (11.0 kB gzip); about 231 KB transferred before fonts swap in |
| Live smoke (`npm run smoke:live`, https://echotrace-7yf.pages.dev) | **14 of 14**; Hunt 1 in-Worker 12 ms, axe 0 critical/serious, 0 CSP violations, Pyodide `Ready`, FCP 1312 ms on that run (444 ms, 752 ms and 1312 ms on three live runs; budget 2000 ms) |

### Defects and findings caught while building

1. **Search button had no usable accessible name** once its label was hidden on phones, then its name did not contain its visible text (WCAG 2.5.3, axe `label-content-name-mismatch`, which failed 10 existing axe tests). Fixed: `aria-label="Search and actions Ctrl K"` and a real space between label and key cap.
2. **Frame rate collapsed to about 15 fps during playback** (median frame 66.7 ms, p95 83-100 ms), which made the cursor-lockstep test report 1.7 s of lag. Measured by disabling effects one at a time: only the animated border-beam (a gradient angle changing every frame around a very tall element) was responsible. Replaced with a static edge plus a `transform`-only light: median frame **16.7 ms (60 fps)**, the same as with every animation off.
3. **Page sections re-rendered on every audio cue** because the whole page now lives inside `App`. Static sections are memoised with stable callbacks.
4. **The call tree scrolled the whole page.** `scrollIntoView` on the active row dragged visitors from the hero to the demo (scrollY 0 to 8100 right after "Hear a bug"), which also paused the hero animation. The tree now scrolls only its own container. This bug could not exist in the old single-screen layout.
5. **Radar flat-under-Mute check flaked** (1 in 3): the analyser smooths over time, so a few spectrum bars from the unmuted run were still fading when the muted run began. Separately, the first redesign counted 122-124 radar pixels at idle (before any audio); the old spectrum colour sat close to blends of the white waveform ring with the periwinkle ring (an inference from the colours, not something I isolated). The spectrum colour moved to a value those blends cannot reach, and the test now waits for the radar to settle flat after Mute, then asserts it stays flat during a muted run. 12 of 12 repeats pass.
6. **"Playing Run A" never showed**: `activeRun` was only set when the first Run B cue arrived, so the before/after bar said "Playback idle" during the whole slow half. Now set when playback starts (also true for compare-previous).
7. **Headline lost its spaces** between lines for assistive tech and copy-paste ("Hear whatyour codeis doing."). Added real spaces.
8. **Phone layout overflowed by 13 px** (nav buttons). Fixed; the narrow-viewport test and the new axe-at-390 test pass.
9. **Tooling:** the editor removes unused imports on save, so an import added before its JSX existed vanished; imports are now added after the markup that uses them. Also a leftover local server on port 4173 once blocked Playwright (stopped by process id).
10. One full-suite run failed `AC-008` (burst took 2.7 s against 2 s) and the page was running at 15 fps at that moment; after fix 2 it is back to about 1.8 s.

### Honest notes

- This is a visual redesign judged by screenshots plus the tests above. I looked at desktop and 390 px captures of every section; I have not had it reviewed by a person who uses a screen reader, and the sticky-step story and spotlight are best judged by eye.
- The hero radar blips are decorative (labelled `main`, `loadCart`, `render`, `format`, `priceCart`), not a trace; the text beside it says the real run is the button.
- Audio is still unauditioned on real mono speakers, and the demo video and Devpost submission are still open (T4.2).

### Wave 4c follow-up: the missing "climb" audio, and a flaky phone overflow (`2026-12-02`, ~21:00-22:30 IST)

- **Missing audio:** the "Deeper calls climb in pitch" lane was the only one without a play button, because no bundled program exercised depth. Added the `deep-calls` preset (`dive(7)`, a chain of nested calls) and a **Hear the climb** button. A new e2e test presses it and reads the real schedule: nine cues, first pitch per depth **262, 311, 349, 392, 466, 523, 622, 698, 784 Hz**, strictly rising, every gain above 0, and one cursor event per cue (so the sound really played). Unit tests: 20 files, **203** tests.
- **Phone overflow that appeared in 1 of 6 cold runs (8 px):** the light sliding along the console's top edge travelled to 380% of its own width, which carried its right edge past the console, and past the viewport on phones. It is a pseudo-element, so it did not show in my element scan. Shortened the travel to 300%. The first test I wrote for this passed even against the old value (a paused compositor animation does not change `scrollWidth`), so I replaced it with a geometry check and confirmed both sides: with the old travel the light ends at **409 px** against a **372 px** console edge, with the fix at **346 px**.
- **Network note:** one full run in this session had 3 Pyodide tests fail with the engine reporting `Offline` within seconds, plus a watchdog timing miss (6136 ms against a 5000 ms ceiling) and a run time of 18 min against about 7. The Pyodide CDN answered in 0.5-2.7 s when probed afterwards, and the next full run passed everything, so I am recording it as CDN/network slowness, not a code change. It does show the live-CDN tests can fail on a bad network.
- **Final numbers:** `npm test` 203 passed; `npx playwright test` **96 passed, 0 skipped, 0 flaky** in 508.9 s (94 before this follow-up, +1 climb, +1 beam geometry).
- **Live first paint is network-bound and variable.** First paint waits for the 220 KB (gzip) script and the stylesheet, so it follows the connection. Eight cold loads of the live site: median 1172 ms, best 868 ms, worst 3360 ms. A later 5-load run had one 9.1 s outlier while the bundle itself downloaded in 72-244 ms from Node, so that was this machine's browser start-up under load, not the server. The live smoke test now judges the **median of five cold loads** (last run: median 1692 ms, best 1480 ms, worst 8240 ms; 15 of 15 checks) instead of one noisy sample. Honest takeaway: the median is under the 2.0 s budget but not by a wide margin, and slow connections will see more. The practical fix, if first paint matters for the video or a judge on a slow link, is code-splitting the demo and the palette out of the first bundle; that has not been done.

---

## Wave 4d Evidence: full-window workspace (`2026-12-02`, ~23:00 IST-`2026-12-03`, Windows / PowerShell)

**Session:** Kiro IDE Autopilot, Claude Sonnet 5.5. Request: show only an upload button on the landing page and open the whole control panel full window instead of a boxed console. I reviewed the idea first and the user chose my variant: keep the hero button **Hear a bug, then its fix**, add **Open the workspace** and **Upload a file**, and move the whole demo into a full-window workspace. All numbers below were measured in this session.

### What was built
- **Workspace:** a Radix `Dialog` (`site/WorkspaceShell.tsx`) named "EchoTrace workspace". Two columns on wide screens (controls, story cards, editor on the left; radar, flame view, results, transcript on the right), one column below 980 px. The open state mirrors the URL hash `#workspace`, so the Back button closes it, Forward reopens it, and `/#workspace` opens it directly.
- **Landing:** the hero has `#hear-button` and a quiet link down the page (the first version also had **Open the workspace** and **Upload a file** there; see the follow-up below); the Try-it section (`site/Launch.tsx`) has a short guide, `#open-workspace`, **Upload a file** and three story cards that open the workspace with that story selected. A file dropped or text pasted anywhere on the story page is imported and the workspace opens with the result (or the error alert for a file over 5 MiB).
- **State lives in `App`, not in the dialog:** the trace, the chosen bug hunt, the toggles and the audio and Python engines survive closing and reopening. B, S and M only act while the workspace is open. The Python status pill sits in the workspace toolbar only (the first version also showed it in the navbar; see the follow-up below).
- **Not added:** no new dependency. Reused `@radix-ui/react-dialog`.

### Results
| Check | Result |
|---|---|
| `npx tsc --noEmit`, `npm test` | exit `0`; 20 files, **203 tests** |
| `npx playwright test` (`CI=1`, shipped CSP, live CDN) | **112 passed, 0 skipped, 0 flaky, 0 failed** in 499.9 s (96 before, **+16** in `tests/e2e/workspace.spec.ts`) |
| `verify:kiro --offline-fallback` | exit `0` |
| New spec covers | full-window geometry (dialog box equals the viewport), story page hidden from assistive technology, hash in the URL; Escape closes, removes the hash, keeps scroll position (within 40 px) and returns focus to the opener; Back and Forward; direct `/#workspace` then Close stays on the site; 57 Tab/Shift+Tab presses never leave the dialog; the `pyodide-pill` only in the workspace, never in the navbar; file input in Try-it; oversize file alert; paste and drop on the story page; story card selects its bug hunt; trace, bug hunt and toggle survive close and reopen; B/S/M inert on the story page and live in the workspace; two-column layout at 1440 px with the toolbar on one row; one column at 390 px with no sideways scroll; axe at desktop (empty and traced) and phone width |
| Bundle | JS 706.2 kB (226.5 kB gzip), CSS 40.2 kB (11.3 kB gzip) |
| Live smoke (`npm run smoke:live`, https://echotrace-7yf.pages.dev) | **19 of 19** on the final run: FCP median **1620 ms** of 5 cold loads (best 1428 ms, worst 2456 ms), workspace opens full window, Hunt 1 85 ms, `while (true)` halted at **5000** steps, Python spiral at **997**, "Hear the climb" **262 to 784 Hz** rising, axe **0** critical/serious on both the story page and the workspace, 0 CSP violations |
| Measured cursor lag (REQ-03.5, limit 32 ms) | emit **6.3 ms**, commit **6.3-17.0 ms** over 8 cues |

### Defects and findings caught while building
1. **The page behind the workspace slowed the audio-synced cursor.** The first full run failed two lockstep tests: cursor emit lag **37 ms** and commit lag **51 ms** against the 32 ms limit. The story page was still running its hero canvas loop (and CSS animations) behind the opaque dialog. Fix: while the workspace is open `html` carries `data-ws-open`, the story root is `visibility: hidden`, and the hero loop stops and restarts on close. Both tests pass again at 6.3 ms and 17.0 ms. The limit was not changed.
2. **Focus did not return to the button that opened the workspace.** The new Escape test caught it: `document.activeElement` was `body` afterwards. The story page becomes hidden before the dialog captures the focused element, so Radix had nothing to restore. The app now remembers the opener and refocuses it on close (`onCloseAutoFocus`).
3. **Toolbar layout:** at 1440 px the Close button dropped onto a second row, and the nav labels wrapped onto two lines. Fixed with a grid toolbar and `white-space: nowrap`; the desktop test asserts the close button is level with the toggles. The sticky nav also let the headline show through at 84% opacity on the story page (screenshot of the Try-it section); it is now 94%.
4. **Tests that assumed the demo was on the landing page** (most of the suite) now open `/#workspace` through one helper (`openApp`); landing checks use `openLanding`. The "light sliding along the console edge" test was removed along with the feature it checked (the boxed console no longer exists). Dialog locators that matched "any dialog" now name the dialog they mean, since two can be open at once.
5. **Live smoke:** the "Pyodide pill starts Warming" check ran after the five-load FCP sample, by which time Python had finished warming, so it failed on a correct page. It now reads the state right after the first load. One earlier smoke run died with `locator.click: Timeout 30000ms exceeded` on the hero button right after a deploy; I could not reproduce it in two later smoke runs and two separate probes (including a 25 s idle wait), so I do not know the cause. The smoke script now prints the first 14 lines of an unexpected error so a repeat would be diagnosable.
6. Tooling: PowerShell here-strings and `\n` inside single-quoted strings corrupted files twice (a literal `\n` landed in a test, and an older edit had left a stray backtick-n in `DESIGN.md` front matter, now fixed). Edits that touch several places now go through script files.

### Honest notes
- I checked the layout from screenshots at 1440 and 390 px and by geometry assertions; nobody has used the workspace with a screen reader. The dialog follows the standard pattern (name, focus trap, Escape, background hidden, focus returned), and axe is clean, which is not the same as a user test.
- Hunt 1's 85 ms live run was under the 100 ms limit by a small margin on a loaded machine; the other live run that session measured 13.5 ms.
- Live first paint is still network-bound (median 1196-1620 ms across three live runs; the budget is 2000 ms).
- Still open (T4.2): push, a real mono listening test, the demo video, and the Devpost submission.

### Wave 4d follow-up: hero and navbar simplified (`2026-12-02`, ~00:30-01:30 IST)
- **Request:** remove **Open the workspace** and **Upload a file** from the hero (keep them in Try it) and remove the Python engine status from the navbar.
- **Change:** hero is now **Hear a bug, then its fix** plus **See how it works**. The navbar is brand, section links, search and menu only; `SiteNav` no longer takes the engine status. The only ways into the workspace are the Try-it section, a story card, the Ctrl+K palette, a dropped or pasted file, or a `/#workspace` link.
- **Tests:** the hero opener id moved to `#open-workspace`; the landing test asserts the hero has neither button, Try it has both, and the banner has no `pyodide-pill`; the workspace test asserts the pill exists only inside the open workspace. AC-001 now checks that the story page has no pill, opens the workspace, then reads `warming`. The live smoke script reads `warming` in a fresh context right after opening the workspace (the long-lived page has already warmed by then).
- **Results:** `tsc` exit 0; `npm test` 20 files; `npx playwright test` **111 passed, 1 failed, 0 skipped, 0 flaky** on the full run (112 tests). The one failure was `a11y.spec.ts` "20 rapid steps in 2 s produce one settled polite announcement": its in-page burst of 20 keystrokes, normally about 2.0-2.3 s, took 10.7 s against a 6000 ms limit (and 4.6 s in an earlier full run). I could not reproduce it afterwards: 10 of 10 solo repeats (2.15-2.24 s each) and 5 of 5 whole-file repeats (35 of 35 tests, 2.0-2.8 s) passed, and the 33 tests I touched passed on their own. One 3-repeat run of the file right after the full run did fail once, so it is intermittent. I do not know the cause; a main thread stalled by CPU contention on this machine during the long run fits the numbers but I did not prove it. The 6000 ms limit was not changed.
- **Deployed** to https://echotrace-7yf.pages.dev. Live smoke **20 of 20**: FCP median **1108 ms** of 5 cold loads (best 880 ms, worst 1896 ms), the story page has no Python status, the pill starts `warming` inside the workspace, Hunt 1 in 15.5 ms, `while (true)` halted at 5000 steps, Python spiral at 997, "Hear the climb" 262 to 784 Hz rising, axe 0 critical/serious on both the story page and the workspace. The first smoke run after my edit failed on a typo of mine (a mangled template literal in the new fresh-context check); fixed and rerun.

### Wave 4e: the workspace redesigned as a dashboard (`2026-12-03`, ~01:30-03:30 IST)
- **Request:** the workspace was "a few pieces arranged on a page"; make it a proper dashboard like real tools, with a sidebar to move between important areas, in the same design language as the story page.
- **Built:** `apps/web/src/workspace/` (`Shell.tsx`, `Panels.tsx`, `sections.ts`) and `styles/workspace.css`; the old boxed layout rules were removed from `console.css` and `site/WorkspaceShell.tsx` was deleted. Header across the top with the four actions and Close; section sidebar with scroll-spy; five metric tiles; a "Latest finding" card; Program beside the file drop; code beside the sonar; flame view; call tree; compare; transcript; and an always-open Guide (what the pictures mean, plus a keyboard table). Below 1100 px the sidebar becomes a chip strip; below 900 px the actions dock at the bottom. No new dependency (icons from `lucide-react`).
- **Contract kept:** every id, test id and accessible name used by the earlier tests is unchanged (`#run-button`, `#play-button`, `#preset-select`, `#code-input`, `summary`, `run-status`, the treegrid, the toggles, and so on). The actions moved from the left panel into the header, the "What am I looking at?" accordion became an always-open card, and the Python status moved into the sidebar.
- **Results:** `tsc` exit 0; `npm test` 203; `verify:kiro --offline-fallback` exit 0; `npx playwright test` **117 passed, 0 failed, 0 skipped, 0 flaky** in 359 s. New dashboard tests cover: header full width and sidebar on the left; canvas scrolls on its own while header, sidebar and the page stay put; five tiles on one row at 1440 px; program beside the file drop and code beside the sonar; tiles empty before a run and equal to the summary's numbers after (including 5,000 steps and "Halted" for the runaway loop); sidebar click scrolls the canvas, moves focus to the area and sets `aria-current`; hand scrolling (real mouse wheel) moves the highlight; the last area stays highlighted after its click; tablet chip strip; phone dock (moves with no scroll, last card clears it, no sideways scroll); axe at desktop, tablet and phone widths. Measured in that run: cursor lag emit **5.7-10.7 ms**, commit **6.3-17.0 ms** (limit 32 ms); 20 rapid tree steps in **2.02 s**; first paint **316 ms**.
- **Defects found while building:** (1) my own `flex: none` on the compare buttons made them 438 px wide on a 390 px phone (79 px of sideways scroll), caught by the new phone test and fixed; (2) a first scroll-spy design froze the highlight for a fixed 700 ms after a click, which is a guess at how long smooth scrolling takes; it now stays on the clicked area until the canvas is scrolled by hand, which also fixes the last areas (Transcript, Guide) that cannot reach the top of the canvas and would otherwise be highlighted wrongly; (3) the test that checked the clicked area's position measured it mid-scroll, so it now waits for the smooth scroll to settle.
- **Intermittent failure, not reproduced:** in the run before this redesign, `a11y.spec.ts` "20 rapid steps in 2 s" took 10.7 s for a burst that normally takes about 2.0-2.3 s (limit 6 s). It passed 10 of 10 solo and 5 of 5 whole-file repeats afterwards, and passed again in the 117-test run above. The cause is unknown; the limit was not changed.
- **Honest notes:** I judged the look from screenshots at 1440, 1280, 1000, 900 and 390 px, not from a person using it. The sidebar and the dock were not tried with a screen reader. The sidebar mode switches wrap onto two lines at 248 px ("Eyes-Free Challenge Mode (B)"); the names are unchanged because the tests and the shortcut hints depend on them.
- **Not deployed.** The deploy command (wrangler pages deploy) was blocked by Kiro's safety check in this session, so https://echotrace-7yf.pages.dev still serves the previous workspace layout. A live smoke run made right after the blocked deploy passed 20 of 20, but it ran against that older build and proves nothing about the dashboard. To publish: `npm run deploy:pages`, or push to `main` to trigger the GitHub workflow, then `npm run smoke:live -- https://echotrace-7yf.pages.dev`.

## Wave 4f Evidence: blind-first review of the whole product (`2026-12-03`, ~10:00-11:20 IST, Windows / PowerShell, Node v26.13.1)

**Session:** Kiro IDE, Claude Opus 5.5. Request: go through the whole project, judge whether it is ready for the demo and whether it really helps blind and low-vision developers, and fix what is needed. Before changing anything I drove the production build with scripted Playwright sessions: screenshots at 1440, 390 and 320 px, a recording of every polite live-region change, the call tree's accessibility snapshot, and forced-colours emulation.

### What the review found (all fixed)
1. **Demo-breaking: the hero left the workspace out of step.** After **Hear a bug, then its fix**, opening the workspace showed the program "Hunt 1: JS N+1 cart lookup (Run A)" with Run B's Map fix in the editor, so **Run trace** reported "No hotspots" for the slow cart. A/B playback swapped the editor to Run B's code but never moved the program picker. Every run now remembers its preset and playback moves the picker with the code (it ends on Run B, `hunt1-b`); "Compare previous run vs current" does the same.
2. **The story page had no live region.** The workspace's region is unmounted while the workspace is closed, so the hero A/B and the four Hear-it tiles gave a screen reader sound and no words (the hero caption is visual only). Added a story-page polite region that takes announcements only while the workspace is closed.
3. **Speech talked over the sound.** A/B playback announced its whole diff summary as Run A started, then one caption per hotspot call: Run A plays 7 hotspot cues 665 ms apart (4.7 s in all), and each settled past the 180 ms debounce, so a screen reader talked through the entire stutter. Now the live region says one short line as the sound starts ("Playing Run A, the slow shopping cart."), "Now Run B, the fixed shopping cart." at the switch, and the result in words once the sound ends ("Done. Run B took 9 fewer steps (49 to 40), hotspots went from 7 to 0."). Stop cancels the result. Per-call captions go to the visible transcript log only, once per frame and run (2 lines instead of 7).
4. **No fast way from the finding to the culprit.** Reaching the call tree took about twenty Tab presses, then walking rows (Hunt 3's culprit is 12 levels down). Added **Go to the culprit** under the latest finding (and as a palette action): it opens the branch, focuses the tree on the culprit row, plays its sound and reads its line of code.
5. **Rows were cryptic when read aloud** ("priceCart 2 6 ticks OK"). Added a Line column and hidden words, so a row reads "priceCart line 11 depth 2 Hotspot 6 ticks Hotspot". A row's spoken caption now ends with its source line ("Code: function priceCart(ids) {"), except in Eyes-Free mode and for profile data, whose line numbers belong to other files.
6. **The summary and the bugfix spec misdescribed the N+1.** The summary said "Hotspot: priceCart (6 loop ticks)", and the exported `bugfix.md` required that priceCart "SHALL complete with materially fewer than 6 loop ticks", which the Map fix (Run B) never does: priceCart still loops 6 times, and what disappears is the 21 loop ticks inside findProduct. New `repeatedCalls()` in `analyzer.ts`; the summary now reads "Hotspot: priceCart at line 11 calls findProduct 6 times, and every call runs its own loop (21 loop ticks in all).", and the spec's Expected Behavior asks for cheap findProduct calls so those 21 ticks fall to near zero. A test checks that Run B meets it (findProduct 0 loop ticks, 0 hotspots).
7. **Imported traces said "loop ticks" for CPU samples** ("findProduct (270 loop ticks)"). Profiles now say "(270 samples)", logs "(repeated 9 times)".
8. **The Python pill announced every warm-up stage** (0, 20, 70 %), which could also cut off a run summary. Only the state word is in its live region now.
9. **Windows High Contrast lost state.** Forced colours drop backgrounds, so a pressed toggle's filled disc, the active tree row and the line highlights disappeared. They are redrawn with system colours under `@media (forced-colors: active)`.
10. **Visible text bugs:** the Run button showed `Tracingâ€¦` (UTF-8 read as Windows-1252) while a trace ran; `README.md` had a literal backtick-n in the repository map and said Hunt 2 halts at 5,000 steps (it halts at step 997 on Python's recursion limit); captions said "1 loop ticks".
11. **Screen-reader browse mode:** NVDA and JAWS use B, S and M as quick-navigation keys in browse mode, so those shortcuts never reach the page there. The keyboard section and the workspace guide now say so and point to the call tree (focus mode) and Ctrl+K.

### Results
| Check | Result |
|---|---|
| `npm test` | exit 0; 21 files, **213 tests** (203 before: +8 in `packages/core/test/explain-n-plus-one.test.ts`, +2 in `apps/web/test/pill.test.ts`) |
| `verify:kiro --offline-fallback`, and with `--stop-gate` | exit 0, exit 0 |
| `npx playwright test` (shipped CSP, live CDN) | **128 passed, 0 failed, 0 skipped, 0 flaky** in 6.6 min (117 before, +11 in `tests/e2e/blind-first.spec.ts`) |
| New E2E coverage | the hero's three narration lines in the story-page region, with no `->` or `%`; a Hear-it tile says only its intro and its result; after the hero, the workspace shows Run B with the picker in step, and Run A then finds its hotspot; Go to the culprit focuses the treegrid on priceCart line 11 and reads its code, reaches findProduct 10+ levels down in Hunt 3 without reading profile code, drops the name in Eyes-Free mode, and is absent for a healthy run; row names; during playback the live region holds exactly the intro and the result while the log gets 2 captions; Stop cancels the result; forced colours keep the pressed disc, the active row and the culprit line opaque |
| Bundle | JS 721.9 kB (231.2 kB gzip), CSS 47.2 kB (12.8 kB gzip) |

### Defects caught in my own work
1. Parallel edits to one file lost an edit twice (the `repeatedCalls` import in `bugfix-spec.ts`, then the `Crosshair` icon import in `Panels.tsx`); `tsc` caught both. I then checked all 43 planned edits by string search before building.
2. My first narration change assigned `workspaceOpenRef.current` above the ref's declaration, which throws at runtime; I moved it below the declaration before building.
3. My forced-colours row rule lost to `.tg-hotspot .tg-frame` (amber text on the system highlight), visible in the screenshot. The selectors now outrank the `console.css` rules, which load later.
4. My first playback test counted the closing summary as a caption (it also contains "Hotspot:"); the filter now matches the per-call form only. axe-core flagged the whole page under forced-colours emulation because it measures the authored colours, so that assertion was dropped; contrast stays covered by the other axe tests.

### Honest notes
- I checked the speech flow by recording live-region changes, not with NVDA, JAWS or VoiceOver. The biggest untested question is whether a reader announces the treegrid's `aria-activedescendant` row (VoiceOver has been weak there); the spoken caption repeats the row's content partly for that reason. A short session with a screen-reader user before the video would settle it.
- The live region still says one line as Run A starts, so a screen reader speaks over the first second or so of the sound. A page cannot tell when the reader has finished speaking, so the sound is not delayed for it.
- Committed and pushed to `main` at the end of the session at the user's request. The push runs `.github/workflows/deploy.yml` (unit tests, Kiro gate and build, then a Cloudflare Pages deploy and the live smoke test); its result is in the repository's Actions tab. `.kiro/settings/mcp.json` (a Cloudflare MCP server the user added) was left out of the commit.

### Wave 4f follow-up: visual polish (`2026-12-03`, ~11:40-12:40 IST)
- **Request:** "the UI still looks ugly; make those scrollbars transparent", from a screenshot of Chrome on Windows with classic grey scrollbars.
- **Why earlier reviews missed it:** headless Chromium hides scrollbars by default (`--hide-scrollbars`), so every screenshot in this log so far showed none. The review screenshots for this change were taken with that flag removed, at 1536 x 770, 1366 x 657 and 1280 x 680.
- **Found and fixed:** (1) grey scrollbar tracks with arrow buttons on the page, the workspace canvas and the sidebar; now a transparent track and a slim rounded thumb everywhere. The first attempt set `scrollbar-width` and `scrollbar-color` globally, and Chrome then ignored the `::-webkit-scrollbar` rules, so the arrow buttons stayed; the standard properties now apply only where the WebKit selector is unsupported. (2) The story page's scrollbar showed beside the workspace; it is hidden while the workspace is open. (3) The sidebar overflowed by 55 px at 770 px of height, so it scrolled and the Python status was cut off, and two of the three switches wrapped onto two lines. The switches are now one-line rows with a key cap, the sidebar is 264 px wide, rows are 40 px (36 and 32 px on short windows), and the engine pill lost its redundant heading: 0 px overflow at all five sizes measured. (4) The flame view's rows were 35 px tall at 1536 px and had no names, and its caption contradicted the picture ("priceCart holds 17%" under a bar 83% wide): rows are now a fixed 26 px with names on wide bars, and the caption reads "priceCart takes 83% of the work, 17% in its own code, the rest in the calls it makes." (5) The story page's nav bar let headlines show through it; it is opaque now. (6) The program name was cut off in the header at 1280 px; its small caption is hidden below 1440 px. (7) The file drop box left a large empty area in its card; it now fills the card, centred, with an upload icon.
- **Tests:** `npm test` 213; `verify:kiro` exit 0; `npx playwright test` **129 passed** (one new test: no sidebar overflow, one-line switches, `aria-keyshortcuts`, transparent track and the hidden page scrollbar at 1366 x 657). The flame test now checks the new caption and labels, and the proportionality test reads the flame total from a `data-total` attribute instead of the caption text.

## Wave 4g Evidence: the workspace redesigned as an instrument (`2026-12-03`, ~12:45-16:00 IST, Windows / PowerShell, Node v26.13.1)

**Session:** Kiro IDE. Request: the scrollbar polish was not the redesign the user expected; they asked for a full redesign of the workspace only (the story page stays as it is), done without stopping to ask. The old workspace was a dashboard: a section sidebar, five metric tiles and a long canvas of cards that scrolled past the code, the tree and the sonar.

### What was built
- **One screen, laid out like an instrument.** A header (brand, the **Program** list grouped into "Acoustic Bug Hunts" and "More programs", **Run trace**, **Play sound**, **Stop**, **Export bugfix.md**, **Close**), the sound track across the top, the Finding over the Source code on the left, the Call tree over the view tabs on the right, and a status bar (the caption line, B, S and M, the Python engine). From 1240 x 600 px nothing but the panes scrolls. Below that it is one scrolling column in reading order, and below 900 px the actions dock at the bottom.
- **Sound track** (`components/SoundTrack.tsx`, new). Every cue of the run as SVG: time left to right (the viewBox is in milliseconds), pitch up the side on a log scale, notes at least 3 px wide, and hotspot pulse trains drawn the way `scheduleCues` plays them. A playhead follows `engine.elapsedMs()` with one transform per animation frame and no React render; with reduced motion it steps from cue to cue. After a comparison it keeps both runs, with the 300 ms gap marked. Clicking a note selects its call (bringing Run A or Run B on screen first), says it and plays it; a hover tooltip shows its caption. For assistive technology the strip is one `role="img"` with a label such as "Sound track: 8 sounds over 4.7 seconds, 7 hotspot bursts."; the call tree stays the operable view.
- **View tabs** (`workspace/Tabs.tsx`, new): Sonar, Flame view, Compare, Transcript, Open a file and Guide, as WAI-ARIA tabs with automatic activation. All panels stay mounted and the others are `hidden`, so the sonar keeps drawing, the drop zone keeps its paste listener and the transcript keeps its history. A comparison opens Compare by itself, and the command palette gained a "Show ..." action for each view.
- **Finding pane** (replaces the metric tiles and the "Latest finding" card). Before a run it names the program in plain words and what to listen for; after a run it shows the summary, **Go to the culprit** and four facts. A run or import error and a stale-result note ("This is the last run of the slow shopping cart. Press Run trace to trace ...") come first.
- **Moved so they are always heard and seen:** the polite live region is now the caption line in the status bar (a live region inside a hidden tab would be silent), and import results and errors are reported in the Finding pane. A file dropped anywhere in the workspace is imported even while Open a file is not shown.
- **Removed:** the section sidebar and its scroll-spy (`workspace/sections.ts`), the metric tiles, and the workspace's copy of the story cards (the story page keeps its own), plus the styles only they used (a script listed every CSS class that no source file mentions; none are left).
- **Fixed on the way:** call-tree rows twelve levels deep (Hunt 3) cut names to "che..." and "li..."; the indent is now 12 px a level, capped at 42% of the frame column. Rows said "1 ticks"; `buildTreeGridRows` in `@echotrace/core` now says "1 tick" (new unit test). The sonar panel scrolled by 8 px at every size; on wide, short panels its note now sits beside it, so the sonar grew from 97 to 151 px at 1366 x 657 and from 226 to 280 px at 1920 x 950.

### Results
| Check | Result |
|---|---|
| `npm test` | exit 0; 21 files, **214 tests** (+1, the tick wording) |
| `verify:kiro --offline-fallback`, and with `--stop-gate` | exit 0, exit 0 |
| `npx playwright test` (shipped CSP, live CDN) | **137 passed, 0 failed, 0 skipped, 0 flaky** in 6.8 min (129 before: the 9 dashboard tests were replaced by 13 layout tests and 4 sound-track tests; the story-card test became a program-picker test). After the unused styles were removed, the workspace, drop-zone and cockpit files ran again: 51 passed |
| New E2E coverage | the layout at 1440 x 900 (header, track, the two columns, status bar at the bottom edge, no page scroll, transparent scrollbar tracks); one screen with usable panes and one-line switches at 1280 x 680, 1366 x 657, 1536 x 770 and 1920 x 950; the Finding before and after a run; the stale note; tab keys (Left, Right, Home, End, wrap-around, Tab into the panel) and the palette opening a view; a file dropped while Open a file is hidden, and its error at the top of the Finding; tablet (sticky header, stacked panes); phone (dock, reading order, the status bar clears the dock); 320 px (no sideways scroll, every docked action named, at least 44 px wide, nothing spilling); axe with each of the six views open and at 1366, 1000 and 390 px; the track (empty label, one note per cue, the playhead moves and leaves, reduced-motion stepping, a note selects and says its call, after a comparison a Run A note brings Run A back) |
| Measured | no page scroll at 1280 x 680, 1366 x 657, 1440 x 900, 1536 x 770 and 1920 x 950; 0 px sideways scroll at 1000, 390, 360 and 320 px; cursor lag emit <= 6.3 ms and commit <= 10.7 ms over 8 cues (limit 32 ms) |
| Bundle | JS 727.0 kB (233.0 kB gzip), CSS 51.6 kB (13.9 kB gzip) |

### Defects caught in my own work
1. Format-on-save removes an import that is not used yet, so imports added one edit before their first use vanished (twice); `tsc` caught both.
2. At 1366 x 657 the first layout was 19 px taller than the window; a short-laptop rule (600-780 px tall) trims the header, track and status bar.
3. On a 390 px phone the status bar's three switches stayed on one line and scrolled 266 px sideways; they wrap there now.
4. At 320 px the offline Python pill ("Python Engine: Offline (JS/TS + .cpuprofile Active)") is 326 px wide and scrolled the page 18 px sideways; it wraps below 560 px. In the phone dock "Play sound" squeezed its icon to about 7 px; below 560 px Stop and Export show only their icons (their names stay), and below 360 px Run and Play drop their icons.
5. My first playhead test waited a fixed 700 ms and failed once in the full run: the first sound on a page waits for the AudioContext to resume, and the playhead rightly stays at 0 until the audio clock moves. The test now waits for it to move. My tab test checked that an empty transcript list was visible, and an empty list has no box; it checks the panel's text instead.

### Honest notes
- No screen-reader user has tried the new layout. The tabs follow the WAI-ARIA pattern and pass axe, but how NVDA, JAWS and VoiceOver announce them and the moved caption line was not checked with a real reader.
- The sound track is for people who see the screen (and anyone watching muted). A screen reader gets one sentence about it; walking the run is still done in the call tree.
- In Eyes-Free mode the Finding still states the culprit, as before the redesign: the challenge hides the source, not the summary.
- I judged the look from screenshots with real scrollbars at 1280 to 1920 px wide and at 320 to 1000 px, not from people using it.
