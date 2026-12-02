# Final Red-Team Review & Gate D Audit — `C7. EchoTrace` (Kiroween 2026)

- **Reviewer:** Wave 5 Principal Red Team (`@c7-red-team`)
- **Audited Date:** `2026-11-25`
- **Target Product:** **`C7. EchoTrace`** (*AST Execution Profiler + Mono-Safe WebAudio Sonar + WAI-ARIA `role="treegrid"` Trace Microscope*)
- **Audited Scope:**
  - Stage 3 Specification Suite (`product/PRD.md`, `engineering/architecture.md`, `engineering/execution-plan.md`, `go-to-market/pitch-and-demo.md`, `submission/compliance-checklist.md`)
  - Kiro-Ready Scaffold Workspace (`workspace/hackathons/kiroween/echotrace/`: `LICENSE`, `.gitignore`, `package.json`, `app.json`, `README.md`, `KIRO_HANDOFF.md`, `agents/*.json`, `.kiro/hooks/trace-a11y-gate.json`, `.kiro/settings/mcp.json`, `.kiro/powers/echotrace/*`, `.kiro/steering/*.md`, `.kiro/specs/echotrace/*`, `.vscode/settings.json`)
- **Authoritative Baselines:** `ideation/red-team-report.md` (`RT-01`–`RT-06`), `research/sponsor-technology.md`, `research/event-and-rules.md`

---

## Gate D Verdict: `CONDITIONAL PASS`

The `C7. EchoTrace` Stage 3 specification suite and `echotrace/` Kiro scaffold pass all **7 Principal Hard Gates (`G1`–`G7`)**, lock every non-negotiable mitigation **`RT-01`–`RT-06`**, maintain **`1` hosted static SPA unit (`$0/mo` through Jan 29, 2027)**, contain **zero placeholders (`TBD`, `TODO`, `FIXME`, `[fill in]`)**, and contain **valid JSON + Line-1 YAML steering frontmatter + explicit `"resources"` on all 3 Kiro Crew agents**.

Transition from **`CONDITIONAL PASS` to unconditional `PASS`** requires fixing **three concrete `MUST_FIX` workspace/doc mismatches** (especially **F-01** and **F-02** below) before opening `echotrace/` in Kiro IDE for Wave 0/1:
1. **`F-01` (`MUST_FIX`):** `.kiro/hooks/trace-a11y-gate.json` calls `node scripts/verify-kiro.mjs`, yet `echotrace/scripts/` is currently empty (and `architecture.md` references `packages/cli/dist/index.js`, which does not exist in `echotrace/`). Opening Kiro IDE before creating `scripts/verify-kiro.mjs` will fail `PreTaskExec` / `Stop` hooks on Wave 0!
2. **`F-02` (`MUST_FIX`):** `echotrace/KIRO_HANDOFF.md` L3 contains the literal token `necrocode/`, which trips `submission/compliance-checklist.md` L145's automated `git grep ... necrocode` purge gate!
3. **`F-03` (`MUST_FIX`):** Align `engineering/architecture.md` (`packages/cli` and `apps/web/e2e/`) with `echotrace/`'s actual workspace layout (`scripts/verify-kiro.mjs` + root `tests/e2e/`), and initialize `packages/{core,mcp}/package.json` + `scripts/verify-kiro.mjs` in `FALSIFY-00` before activating Kiro spec waves.

---

## 1. Findings Register (`BLOCKER` / `MUST_FIX` / `NOTE`)

| ID | Severity | File & Exact Line(s) | Observed Finding | Exact Fix Required |
|---|---|---|---|---|
| **F-01** | **`MUST_FIX`** | `echotrace/.kiro/hooks/trace-a11y-gate.json` L13, L24, L35; `echotrace/package.json` L24; `echotrace/scripts/` *(empty)*; `engineering/architecture.md` L47, L117–118, L145–154, L196–198, L405–407, L723, L737–738 | **Missing `scripts/verify-kiro.mjs` + `packages/cli` Drift:** All three v1 hooks (`PostFileSave`, `PreTaskExec`, `Stop`) and `npm run verify:kiro` invoke `node scripts/verify-kiro.mjs`, but `echotrace/scripts/` currently contains **zero files**. Additionally, `engineering/architecture.md` specifies `packages/cli/dist/index.js` (`@echotrace/cli`), whereas `echotrace/package.json` L17, `echotrace/.kiro/steering/{tech,structure}.md` L7, `execution-plan.md` L72–73, and `.kiro/specs/echotrace/tasks.md` L16 intentionally omit `packages/cli` and run `scripts/verify-kiro.mjs` directly. If `PreTaskExec` or `Stop` fires in Kiro IDE before `scripts/verify-kiro.mjs` exists, Wave 0 will immediately error out. | (1) Author a working `echotrace/scripts/verify-kiro.mjs` (`--changed`, `--pre-task`, `--stop-gate`, `--offline-fallback`) during `FALSIFY-00` **before** running spec tasks in Kiro IDE; (2) Update `engineering/architecture.md` (L47, L117–118, L145–154, L196–198, L405–407, L723, L737–738) to remove `@echotrace/cli` / `packages/cli` and reflect `scripts/verify-kiro.mjs` directly over `@echotrace/core`. |
| **F-02** | **`MUST_FIX`** | `echotrace/KIRO_HANDOFF.md` L3 vs. `submission/compliance-checklist.md` L145 | **Self-Tripping `necrocode` String in `KIRO_HANDOFF.md`:** `echotrace/` is 100% clean of `billing_processor`, `differential_runner`, `ast_server`, root `mcp.json`, and Python 2 shims—**except** `echotrace/KIRO_HANDOFF.md` L3 says *"renamed from legacy `necrocode/`"*. Running `compliance-checklist.md` L145's automated check (`git grep -nE '...\|necrocode\|...'`) will **FAIL and exit `1`** on this line. *(Note: `echotrace/.kiro/steering/structure.md` L9 has the same word in a "Never reuse..." rule; keep `.kiro/steering/` checkable or exempt steering prose explicitly if retained.)* | Reword `echotrace/KIRO_HANDOFF.md` L3 (and optionally `echotrace/.kiro/steering/structure.md` L9) to say *"cleanly initialized workspace, zero legacy demo code or Python 2 shims"*—or tighten `compliance-checklist.md` L145 so `git grep` excludes explanatory non-code notes—so the Pre-Submit script exits `0` out of the box. |
| **F-03** | **`MUST_FIX`** | `engineering/architecture.md` L178–180, L200–201 vs. `echotrace/package.json` L20–22 & `echotrace/tests/e2e/` | **Test Directory & Script Path Mismatch:** `architecture.md` L178–180 puts Playwright specs under `apps/web/e2e/` and L200–201 delegates `npm test` / `npm run test:e2e` per workspace, while `echotrace/` scaffolds `tests/e2e/` at repo root and `echotrace/package.json` L20–22 defines `"test": "vitest run"` and `"test:e2e": "playwright test"` at root. Also, `packages/core`, `packages/mcp`, and `apps/web` directories are currently empty scaffolds awaiting `FALSIFY-00`. | Standardize `architecture.md` L178–180 & L200–201 on root `tests/e2e/` + root `vitest run` / `playwright test` (matching `execution-plan.md` L70–71 and `echotrace/package.json`), and initialize `packages/core/package.json`, `packages/mcp/package.json`, and `apps/web/package.json` in `FALSIFY-00`. |
| **F-04** | **`NOTE`** | `echotrace/.kiro/powers/echotrace/mcp.json` L6 + `mcp-entry.mjs` L1–19 | **Power Entry-Point Path Guard Verified:** Confirmed `echotrace/.kiro/powers/echotrace/mcp.json` delegates cleanly to `mcp-entry.mjs`, which checks both `process.cwd()/packages/mcp/dist/index.js` and `../../../packages/mcp/dist/index.js` relative to `import.meta.url` and exits `2` on stderr if unbuilt. | No change needed; include `mcp-entry.mjs` resolution check inside `scripts/verify-kiro.mjs --validate-manifests`. |
| **F-05** | **`NOTE`** | `echotrace/README.md` L30 & `echotrace/KIRO_HANDOFF.md` L22–24 | **Placeholder-Free & Honest Scaffold Status:** Zero `TBD`, `TODO`, `FIXME`, or `[fill in]` strings exist across all 5 Stage 3 docs or `echotrace/`. `README.md` L28–31 explicitly documents trusting the workspace in Kiro IDE and explains the `PostFileSave` agent-edit vs. `npm run verify:kiro` human/CI parity rule. | Keep `README.md` updated with the live Cloudflare Pages / Vercel HTTPS URL and YouTube/Vimeo video link in Wave 8 / Wave 10. |

---

## 2. Cross-File Consistency & Schema Audit Matrix

### 2.1 Stage 3 Document Alignment (`FR`, `NFR`, `AC`, Deadlines, Topology)

| Audit Check | `PRD.md` | `architecture.md` | `execution-plan.md` | `pitch-and-demo.md` | `compliance-checklist.md` | Status |
|---|---|---|---|---|---|---|
| **IDs (`FR-001`..`FR-012`, `NFR-001`..`NFR-007`, `AC-001`..`AC-016`)** | All `12` FRs, `7` NFRs, `16` ACs defined (`§7`, `§10.1`) | References `FR-001`–`FR-012`, `NFR-004`, `AC-003/004/010`, `REQ-01`–`05`, `PBT-01`–`06` | Maps `WBS-01`–`20` to `FR`/`NFR`/`AC-001`–`016` | Maps 5 rubric pillars + video beats to `RT-01`–`05` | References `AC-001`–`016` | **PASS** |
| **Credit Request Cutoff** | `Dec 1, 2026 12:00 PM PST` (`Dec 2, 1:30 AM IST`) (`§8.3`) | Implicit | `Tue Dec 1, 12:00 PM PST` (`Wed Dec 2, 1:30 AM IST`) (`§1`, `WBS-18`) | — | `Tue Dec 1, 2026, 12:00 PM PST` (`§1`) | **PASS** |
| **Submission Close** | `Dec 4, 2026 2:00 PM PST` (`Dec 5, 3:30 AM IST`) | — | `Fri Dec 4, 2:00 PM PST` (`Sat Dec 5, 3:30 AM IST`), target `>=3h` early (`11:00 AM PST`) | `Fri, Dec 4, 2026, 2:00 PM PST` | `Fri Dec 4, 2026, 2:00 PM PST` (`§1`) | **PASS** |
| **Live Uptime Through** | `Jan 29, 2027` (`$0/mo`, `1` static SPA unit) | `Jan 29, 2027` (`$0/mo`, `1` hosted static SPA unit) | `Jan 29, 2027` (`$0/mo`, `1` static unit) | `Jan 29, 2027` (`$0/mo`, `1` unit) | `Jan 29, 2027` (`$0/mo`, `1` unit) | **PASS** |
| **Video Length & Mono Check** | `<= 3:00` (`150–165s`), mono-verified (`NFR-003`, `NFR-006`) | Mono-safe WebAudio + `AnalyserNode` (`§3.1`, `§3.4`) | `2:35` (`155s <= 180s`), `ffmpeg -ac 1` mono laptop check (`§6.2`) | `2:35` (`155s <= 180s`), `ffmpeg -ac 1` mono laptop check (`§2.1`) | `<= 3:00` (`2:35`), `ffmpeg -ac 1` mono check (`§5.1`, `§5.2`) | **PASS** |
| **CLI / E2E Paths** | `scripts/verify-kiro.mjs` | Uses `packages/cli` + `apps/web/e2e/` *(drift)* | Uses `scripts/verify-kiro.mjs` + `tests/e2e/` | Uses `scripts/verify-kiro.mjs` | Uses `scripts/verify-kiro.mjs` | **`MUST_FIX` (`F-01`, `F-03`)** |

### 2.2 `echotrace/` Kiro Schema, Frontmatter, Crew & Hygiene Audit (Directly Inspected)

| File Inspected | Verification Check | Observed Result |
|---|---|---|
| `echotrace/LICENSE` | Top-level OSI license | **PASS** (`MIT License`, Copyright 2026 EchoTrace Contributors, L1–21) |
| `echotrace/.gitignore` | Does NOT ignore `.kiro/`, `app.json`, or `agents/` | **PASS** (L1–12 ignore only `node_modules/`, `dist/`, `.env*`, logs, test/coverage artifacts) |
| `echotrace/app.json` | Valid JSON Kiro Crew manifest (`name`, `version`, `displayName`, `description`, `mcpServers`, `agents`) | **PASS** (`ConvertFrom-Json` OK; `trace-sonifier` + all 3 agents registered) |
| `echotrace/agents/{trace-profiler,audio-composer,aria-navigator}.json` | Valid JSON + explicit `"resources": ["file://.kiro/steering/**/*.md"]` | **PASS** (All 3 files parse cleanly and declare `"resources": ["file://.kiro/steering/**/*.md"]`) |
| `echotrace/.kiro/hooks/trace-a11y-gate.json` | Official `"version": "v1"`, `"hooks": [...]`, PascalCase triggers, regex `"matcher"`, `"type": "command"` | **PASS** (`PostFileSave` `^(apps|packages)/.*\\.(ts|tsx|py)$`, `PreTaskExec`, `Stop`; zero legacy keys) |
| `echotrace/.kiro/settings/mcp.json` | Located at `.kiro/settings/mcp.json` (no root `mcp.json`), valid `mcpServers.trace-sonifier` | **PASS** (`command: "node"`, `args: ["packages/mcp/dist/index.js"]`, `disabled: false`, `autoApprove` list; no root `mcp.json`) |
| `echotrace/.kiro/powers/echotrace/{plugin.json,mcp.json,mcp-entry.mjs,skills/echotrace/SKILL.md}` | `agent-plugins.org` v1.0.0 `$schema`, valid JSON, CWD-safe `mcp-entry.mjs`, skill markdown | **PASS** (All JSONs valid; `SKILL.md` frontmatter on Line 1) |
| `echotrace/.kiro/steering/{product,tech,structure,aria-audio-rules}.md` | YAML frontmatter `---` on **Line 1**; `inclusion: always` (3 files) & `inclusion: fileMatch` (1 file) | **PASS** (All 4 files start with `---` on Line 1; `aria-audio-rules.md` targets `apps/web/src/**/*` & `packages/core/src/**/*`) |
| `echotrace/.kiro/specs/echotrace/{requirements,design,tasks}.md` | Strict EARS `WHEN ... THE SYSTEM SHALL ...` syntax, PBT links (`PBT-01`–`PBT-06`), wave tasks (`Wave 0`–`Wave 4`) | **PASS** (`11` EARS clauses across `R1`–`R5`, `6` PBT invariants, `FALSIFY-00`–`04` + `T1.1`–`T4.2`) |
| Legacy `necrocode/` Purge & Placeholder Scan | Zero `billing_processor`, `differential_runner`, `ast_server`, Py2 shims, `TBD`/`TODO`/`FIXME` | **CONDITIONAL (`F-02`)** (Zero legacy files/stubs/placeholders; only `KIRO_HANDOFF.md` L3 mentions the string `necrocode/` in prose) |

---

## 3. Principal Hard Gates (`G1`–`G7`) & `RT-01`–`RT-06` Lock Verification

| Gate / Mitigation | Verification Outcome | Supporting Proof |
|---|---|---|
| **`G1` Eligibility & Jan 29, 2027 Free URL (`RT-06`)** | **PASS** | Clean `echotrace/` directory, MIT `LICENSE`, root `/.kiro/` untracked-safe, `$0/mo` `1`-unit static Vite/React/TS/Workers SPA with `0` backend servers and `0` API keys. |
| **`G2` Sponsor Load-Bearing (`RT-05`)** | **PASS** *(pending `F-01`)* | Shared `@echotrace/core` powers browser SPA, `trace-sonifier` MCP, `.kiro/powers/echotrace/`, Kiro Crew (`app.json` + 3 agents), EARS PBT, and v1 `PostFileSave`/`PreTaskExec`/`Stop` hooks + `npm run verify:kiro`. |
| **`G3` Anti-Cliché & Plain-English** | **PASS** | Unprecedented *Frankenstein* synthesis (AST/Pyodide + mono-safe WebAudio + WAI-ARIA `treegrid`); explicitly rejects Clichés #1–#3. |
| **`G4` Real-Brain Anti-Stub (`RT-01`, `RT-04`)** | **PASS** | Live editable starter scripts (zero canned JSON), real Acorn/TS AST Worker (`0ms` cold start, `<100ms`), background Pyodide `sys.settrace` Worker, real `AnalyserNode` waveform, `range(12) -> range(4)` proportionality test (`AC-002`). |
| **`G5` Stack Budget (`<= 2` Units)** | **PASS** | Strictly **`1`** hosted runtime unit (`apps/web/dist` static SPA + browser Web Workers). |
| **`G6` Multi-Actor / HITL** | **PASS** | 4-actor closed loop: Developer/Kiro Agent -> Isolated Workers -> `@echotrace/core` + WebAudio/ARIA + Kiro Gates -> Keyboard-only Human Navigator (`Arrow*`/`Alt+Arrow*`/Mute toggles). |
| **`G7` 20s Hook, Mono Legibility & Sandbox Safety (`RT-01`–`RT-04`)** | **PASS** | Instant `<100ms` JS trace hook (`0:00–0:20`), mono-safe depth pitch + N+1 sawtooth pulse + discordant halt chime + Visual Sonar + `aria-live="polite"` debounce (`>=180ms` + `cancel()`), `maxSteps: 5000` / `timeoutMs: 2500` + `Worker.terminate()`, blocked network/DOM APIs, `0` main-thread `eval()`. |

---

## 4. Sign-Off Action Before Kiro IDE Launch

Before starting `Wave 0` (`FALSIFY-00`) in Kiro IDE:
1. Create `echotrace/scripts/verify-kiro.mjs` (and `packages/{core,mcp}/package.json` stubs) so `.kiro/hooks/trace-a11y-gate.json` executes cleanly on the very first Kiro task (`F-01`).
2. Edit `echotrace/KIRO_HANDOFF.md` L3 to remove the literal `necrocode/` string (`F-02`).
3. Update `engineering/architecture.md` to drop the unused `packages/cli` reference and standardize E2E tests at root `tests/e2e/` (`F-01`, `F-03`).
