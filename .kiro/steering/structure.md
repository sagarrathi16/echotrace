---
inclusion: always
---

# EchoTrace Repository Structure

- Standalone repository root: `<repo-root>` (`echotrace/`, zero path coupling to external repos, zero legacy stubs).
- Workspace layout:
  - `AGENTS.md`: Root cross-agent working agreement loaded automatically by Kiro.
  - `.kiro/`: Committed root directory containing `skills/echotrace-{profiler,sonar,a11y}/SKILL.md`, `agents/{trace-profiler,audio-composer,aria-navigator}.json`, `hooks/trace-a11y-gate.json` (`v1`), `settings/mcp.json`, `powers/echotrace/`, `specs/echotrace/`, and `steering/`.
  - `app.json` & `agents/*.json`: Kiro Crew App manifest and synced custom agent definitions (`includeMcpJson: true`, `permissions.rules`, `resources` including `file://.kiro/steering/**/*.md` and `skill://.kiro/skills/*/SKILL.md`).
  - `packages/core`: `src/{types,instrumentor,importers,analyzer,diff,sonifier,bugfix-spec,aria-validator,presets}.ts` + `test/*.test.ts` (`fast-check` PBT).
  - `packages/mcp`: `src/{index,schemas,tools}.ts` + `test/stdio-handshake.test.ts`.
  - `apps/web`: `src/{workers,audio,components/{CodeEditorPane,ProfileDropzone,EyesFreeCurtain,DiffCompareBar,PyodideStatusPill,VisualSonarCanvas,FlameRadar,TraceTreeGrid,BugfixDrawer,LiveTranscript,SoundTrack},workspace/{Shell,Panels,Tabs}}.tsx` (the workspace: header, sound track, finding and code beside the call tree and view tabs, status bar).
  - `tests/e2e`, `scripts/verify-kiro.mjs`, `docs/{KIRO_EVIDENCE.md,product/,engineering/,go-to-market/,ideation/,research/,submission/}`.
- Root `package.json` `"prepare"` and `"preverify:kiro"` MUST build `packages/core` and `packages/mcp` (`packages/*/dist`) so clean clones execute `npm run verify:kiro -- --offline-fallback` immediately after `npm ci`.
- Never add `.kiro/`, `.kiro/agents/`, `.kiro/skills/`, `app.json`, or `agents/` to `.gitignore`.
- Keep hosted deployment strictly 1 static Vite + React + TypeScript + Web Workers SPA unit (`apps/web/dist`) costing `$0/mo` with zero external API keys through Jan 29, 2027.
