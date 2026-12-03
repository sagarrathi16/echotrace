# Kiro IDE & CLI Engineering Execution Handoff — EchoTrace (`C7`)

This standalone repository (`echotrace/`) builds **EchoTrace: Acoustic Code Sonar** across Waves 0–4 for **Fri Dec 4, 2026, 2:00 PM PST (`Sat Dec 5, 3:30 AM IST`)**.

> **Status (Dec 3, 2026):** Waves 0–3 and **T4.1** (full Playwright + axe-core audit, clean-room build) are complete and committed. The static app is deployed to Cloudflare Pages at <https://echotrace-7yf.pages.dev> with a least-privilege CSP (`apps/web/public/_headers`); a push to `main` redeploys it through `.github/workflows/deploy.yml`. The demo is a full-window workspace (`/#workspace`) opened from the story page, redesigned in Wave 4g as one screen: the program and the actions in the header, a sound track of every cue with a playhead, the finding and the code beside the call tree and the view tabs, and a status bar with the caption line and the B, S and M switches. **Still open (T4.2):** check the GitHub About section, a real mono listening test of the audio, a short session with a screen-reader user, the `<= 3:00` mono demo video, and the Devpost submission (`>= 3 h` early). Verified numbers live in [`docs/KIRO_EVIDENCE.md`](docs/KIRO_EVIDENCE.md); check the live site with `npm run smoke:live -- <url>`.
>
> Sections 1–3 below remain accurate. Section 4 is the original Wave 0 starter prompt, kept for reference.

---

## 1. Complete Kiro Harness Map Inside This Directory

- **`AGENTS.md` (Root Auto-Loaded Contract):** Architectural invariants, `$0/mo` single-unit rule, `maxSteps=5000` / `timeoutMs=2500` Worker bounds, mono audio restraint, and stop rules.
- **`.kiro/steering/`:** Always-on (`product.md`, `tech.md`, `structure.md`) + `fileMatch` (`aria-audio-rules.md`).
- **`.kiro/skills/` (Slash Commands in Kiro Chat):**
  - `/echotrace-profiler` — AST/Pyodide Worker isolation, circuit breakers, `.cpuprofile`/stack importers, `bugfix.md` & `trace-sonifier` MCP.
  - `/echotrace-sonar` — Anomaly-first mono WebAudio (`<= 0.12` healthy baseline), `diffTraces()`, `AnalyserNode` Radial Sonar, beat-synced line/row cursor (`<= 32 ms`).
  - `/echotrace-a11y` — Semantic `role="treegrid"`, `Eyes-Free Mode (B)`, keyboard traversal, `>= 180 ms` debounced `aria-live="polite"`, `@axe-core/playwright`.
- **`.kiro/specs/echotrace/`:** EARS `requirements.md` (`R1`–`R6`, `REQ-01.4` 3 Acoustic Bug Hunts, `REQ-03.5` beat-synced cursor), `design.md` (`PBT-01`–`PBT-09`), and 66-hour `tasks.md` (`Wave 0`–`Wave 4`).
- **`.kiro/agents/*.json` & `agents/*.json` + `app.json`:** Synchronized Kiro Crew definitions (`trace-profiler`, `audio-composer`, `aria-navigator`) with `"includeMcpJson": true`, V3 `"permissions.rules"`, and explicit steering + `skill://` resources.
- **`.kiro/hooks/trace-a11y-gate.json` & `scripts/verify-kiro.mjs`:** Zero-credit command hooks: `SessionStart`, `PostFileSave`, `PreTaskExec` (`exit 2`), `Stop` (`exit 0` + STDOUT JSON `{"decision":"block"}`).
- **`.kiro/settings/mcp.json` & `.kiro/powers/echotrace/`:** 5-tool `trace-sonifier` stdio MCP (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`) + Kiro Power.
- **`docs/` (`KIRO_EVIDENCE.md`, `product/PRD.md`, `engineering/`, `go-to-market/`, `submission/`):** Authoritative specs, pitch/demo script, Devpost checklist, and live evidence log.

---

## 2. Model Selection Strategy (Credit-Safe for Dec 2–4 Crunch)

From official Kiro model pricing (`kiro.dev/docs/models.md`):
1. **Free Tier + Low-Cost Boilerplate / Tests / Refactoring:**
   - Use **`Qwen3 Coder Next` (`0.05x`)** or **`MiniMax M2.5` (`0.25x`)** / **`DeepSeek 3.2` (`0.25x`)** for `tsconfig` setup, repetitive Vitest/Playwright scaffolding, CSS/layout tweaks, and mechanical fixes.
2. **Core Architecture, Spec-to-Code, WebAudio DSP & Subtle Worker Bugs:**
   - Use **`Auto` (`1.0x`)** or **`Claude Sonnet 4.5` (`1.3x`)** *(Free + Paid)*—or **`Claude Sonnet 4.6` (`1.3x`)** / **`GPT-5.6 Luna` (`0.6x*`)** if Pro/bonus credits arrive.
3. **Hard Circuit-Breaker / Spec Reasoning / Final E2E Unblocking Only:**
   - Reserve **`Claude Opus 5.5` (`2.0x`, Paid)** strictly for blocking architectural bugs or `PBT` counterexample triage; never waste `2.0x–4.4x` models on boilerplate.
4. **Zero-Credit Verification:** Hooks (`SessionStart`, `PostFileSave`, `PreTaskExec`, `Stop`) use `"type": "command"` (`0` credits!) via `node scripts/verify-kiro.mjs`.

---

## 3. Step-by-Step Professional Orchestration in Kiro IDE

1. **Open the `echotrace/` repository root in Kiro IDE** -> click **Trust Workspace** -> confirm `SessionStart` hook logs `[EchoTrace SessionStart] Standalone root verified...`.
2. **Initialize git & verify `.kiro/` is tracked** (already done cleanly if `git check-ignore .kiro` exits `1`; if not yet pushed, create a **brand-new public GitHub repo** with **MIT License** selected in GitHub UI so About shows `MIT license`).
3. **Run Kiro Spec Workflow First (Don't Vibe-Code Raw Prompts!):**
   - Open `.kiro/specs/echotrace/requirements.md` -> Run **Refine Requirements** / inspect EARS clauses (`REQ-01.1`..`REQ-06.2`).
   - Open `.kiro/specs/echotrace/design.md` -> Verify `PBT-01`..`PBT-09` align cleanly before generating tasks/code.
   - Start **`Wave 0` (`FALSIFY-00`..`FALSIFY-04`)** cleanly inside Hours 0–3 (enforce the **90-minute Pyodide timebox**: if CDN WASM blocks in browser tests, lock graceful `Python Engine: Offline` and keep all JS/TS + `.cpuprofile` + stack-log execution 100% live).
4. **Switch Specialists / Skills Deliberately Per Wave:**
   - **Wave 1 (`@echotrace/core` + PBT):** Use `/echotrace-profiler` + `/echotrace-sonar` + `/echotrace-a11y` (or Crew agent `trace-profiler` / `audio-composer` / `aria-navigator`). Run `npm run test:pbt` after every module.
   - **Wave 2 (`@echotrace/mcp` + Gate Parity):** Build `packages/mcp`, verify `npm run verify:kiro -- --offline-fallback` passes, then run Kiro MCP tool self-tests (`inspect_trace`, `compare_traces`, `export_bugfix_spec`, `check_aria_invariants`).
   - **Wave 3 (`apps/web` Workers, Dropzone, Radial Sonar & `role="treegrid"`):** Implement Workers + main-thread `Worker.terminate()`, WebAudio DSP + `VisualSonarCanvas` + beat-synced cursor (`REQ-03.5`), `EyesFreeCurtain` (`B`), and `BugfixDrawer`.
   - **Wave 4 (`@axe-core/playwright`, Clean-Room Build, `$0/mo` Deploy, `2:35` Mono Video):** Verify zero violations across all 5 states, deploy static `apps/web/dist`, downmix demo audio to mono (`ffmpeg -ac 1`) to test laptop speaker legibility, update `docs/KIRO_EVIDENCE.md`, and submit `>= 3h` early.

---

## 4. Original Wave 0 Starter Prompt (historical: Waves 0–3 and T4.1 are done)

```text
Read AGENTS.md, .kiro/steering/*.md, .kiro/specs/echotrace/{requirements,design,tasks}.md, and docs/engineering/architecture.md.

First load /echotrace-profiler, /echotrace-sonar, and /echotrace-a11y and execute ONLY Wave 0 (FALSIFY-00 through FALSIFY-04) in this repository root without skipping tests:
1. Create tsconfig.base.json, packages/core/tsconfig.json, packages/mcp/tsconfig.json, and install workspace dependencies (typescript, vitest, fast-check, acorn, acorn-walk, zod, vite, react, react-dom, @playwright/test, @axe-core/playwright). Confirm `node scripts/verify-kiro.mjs --offline-fallback` passes.
2. Prove the vertical core slices: Acorn/TS AST Worker (<100ms), .cpuprofile parser (`parseCpuProfile`), timeboxed (<=90m) Pyodide `sys.settrace` Worker with graceful `Offline` fallback and `maxSteps=5000`/`timeoutMs=2500` `Worker.terminate()` respawn, anomaly-first mono WebAudio + Radial Sonar + beat-synced line cursor (`REQ-03.5`), minimal `role="treegrid"` + Eyes-Free Mode (`B`) passing `@axe-core/playwright`, and 5-tool `trace-sonifier` stdio MCP handshake.
3. After FALSIFY-00..04 pass, update tasks.md checkboxes, record exact verified outputs and caught defects in `docs/KIRO_EVIDENCE.md`, and summarize readiness for Wave 1.
```
