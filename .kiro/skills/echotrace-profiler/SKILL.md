---
name: echotrace-profiler
description: Build and verify @echotrace/core execution instrumentation, Worker circuit breakers (maxSteps=5000, timeoutMs=2500), V8 .cpuprofile/stack-log importers, Kiro bugfix.md generator, and trace-sonifier MCP server. Use when implementing packages/core, packages/mcp, or Web Workers.
---

# EchoTrace Profiler Workflow

Follow this workflow when implementing or auditing `packages/core/src/{types,instrumentor,importers,analyzer,bugfix-spec,presets}.ts`, `packages/mcp/`, or `apps/web/src/workers/`:

1. **Enforce Core Bounds & Pure Exports:**
   - Keep `@echotrace/core` completely free of `window`, `document`, DOM APIs, and Node `fs`/`path`.
   - Enforce `maxSourceBytes = 131072`, `maxProfileBytes = 5242880`, `maxTreeNodes = 5000`, `maxSteps = 5000`, `timeoutMs = 2500`.
   - Never use `eval()`, `new Function()`, or regex loop counting in `@echotrace/core` or `apps/web` main thread. Use Acorn + `acorn-walk` (`typescript` transpileModule only when needed for TS) inside `js-tracer.worker.ts` and strict `JSON.parse()` for `.cpuprofile` / Chrome Trace JSON.

2. **Worker Isolation & Timebox Guard:**
   - In `js-tracer.worker.ts`, shadow `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, and `importScripts` inside execution scope before evaluating instrumented AST code.
   - In `pyodide-tracer.worker.ts`, block `urllib`, `http`, `socket`, `js`, and `pyodide_js`, install deterministic `sys.settrace` step guard, and enforce a **90-minute Wave 0 timebox**: if Pyodide WASM/CDN proves unstable in browser tests, expose `Python Engine: Offline` gracefully rather than blocking JS/TS + `.cpuprofile` + stack-log shipping.
   - On main thread, wrap every worker execution in a `2500 ms` `Worker.terminate()` timer that emits `TraceLimitExceeded` and respawns a fresh worker.

3. **3 Acoustic Bug Hunts (`presets.ts`):**
   - Provide runnable presets covering all three Hunts (`REQ-01.4`): (1) JS/TS N+1 Cart Lookup Run A vs. Patched Map Run B (`Eyes-Free Blindfold`), (2) Python `sys.settrace` Infinite Spiral (tests `maxSteps`/`Worker.terminate()`), and (3) Sample V8 `.cpuprofile` Slow Checkout Trace + drag-and-drop own code/profile.

4. **MCP & Verification Commands:**
   - Validate the 5-tool stdio MCP server (`inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`) emits zero `stdout` bytes on `notifications/initialized`.
   - Run `npm run build:packages`, `npm run test:pbt`, and `npm run verify:kiro` after changes and record any caught PBT counterexample in `docs/KIRO_EVIDENCE.md`.
