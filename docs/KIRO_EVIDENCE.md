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
