---
name: echotrace
description: Profile TypeScript/JavaScript/Python traces or V8 .cpuprofile/stack logs, compute anomaly-first mono-safe sonification schedules and A/B audio diffs, validate WAI-ARIA treegrid invariants, and emit Kiro bugfix.md specs via trace-sonifier MCP.
---

# EchoTrace Power Skill

Use the `power-echotrace-trace-sonifier` MCP tools whenever analyzing execution bottlenecks, `.cpuprofile`/stack logs, Before/After regressions, sonification mappings, `role="treegrid"` accessibility trees, or generating Kiro `bugfix.md` specs:

1. **`inspect_trace`**: Pass `{ language, source, maxSteps: 5000, timeoutMs: 2500 }` where `language` is `'typescript' | 'javascript' | 'python' | 'cpuprofile' | 'stacklog'` to obtain deterministic call-tree metrics (`depth`, `loopTicks`, `isHotspot`, `limitExceeded`, `diagnosticSummary`).
2. **`sonify_hotspots`**: Pass `{ language, source }` or an existing analysis object to generate the anomaly-first mono-safe `SonificationSchedule` (soft `gain <= 0.12` healthy baseline, rising pentatonic depth pitch, sawtooth N+1 pulse bursts, descending discordant halt chime).
3. **`check_aria_invariants`**: Pass serialized `treegrid` rows plus `{ livePoliteness, debounceMs, cancelsSpeech }` to verify `aria-level >= 1`, `1 <= ariaPosInSet <= ariaSetSize`, monotonic depth, and non-flood `aria-live="polite"` hygiene.
4. **`compare_traces`**: Pass `{ before, after }` to compute quantitative step, hotspot, depth, and halt deltas (`TraceDiffResult`) plus Before/After acoustic contrast.
5. **`export_bugfix_spec`**: Pass an analysis object or `{ language, source, featureSlug }` to emit a valid 3-block Kiro `bugfix.md` specification (`Current Behavior (Defect)`, `Expected Behavior (Correct)`, `Unchanged Behavior (Regression Prevention)` with `SHALL CONTINUE TO`).

Always preserve `@echotrace/core` limits (`maxSteps: 5000`, `timeoutMs: 2500`, `maxSourceBytes: 131072` for code, `maxProfileBytes: 5242880` for profiles) and never bypass `npm run verify:kiro`.
