---
inclusion: always
---

# EchoTrace Technical Standards

- Share `@echotrace/core` (`packages/core`) as the single deterministic TypeScript source of truth across `apps/web`, `packages/mcp`, and `scripts/verify-kiro.mjs`.
- Keep `@echotrace/core` 100% DOM-free and Node-free in its library exports (including `importers.ts`, `diff.ts`, `bugfix-spec.ts`, and `presets.ts`).
- Enforce `maxSourceBytes: 131072` (128 KiB) for executable JS/TS/Python code, `maxProfileBytes: 5242880` (5 MiB) and `maxTreeNodes: 5000` for read-only `.cpuprofile`/Chrome Trace JSON/stack-log parsing (strict `JSON.parse()` only, zero `eval()`/`new Function()`), `maxSteps: 5000`, and `timeoutMs: 2500` across Workers with main-thread `Worker.terminate()` respawn.
- Forbid `eval()` and `new Function()` on `window`; shadow/block `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, and `importScripts` inside JS Worker scope, and poison `urllib`, `http`, `socket`, `js`, and `pyodide_js` inside the Pyodide Worker. Preserve graceful offline degradation (`Python Engine: Offline`) if Pyodide WASM/CDN fails or exceeds its 90-minute Wave 0 validation timebox.
- Expose numeric `line` (`>= 1`) and `nodeId` on every `SonificationCue` so playback drives a beat-synced cursor (`<= 32 ms`) across source lines, Radial Sonar rings, and `role="treegrid"` rows.
- Keep `packages/mcp` (`trace-sonifier` 5-tool server: `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, `export_bugfix_spec`) strictly JSON-RPC 2.0 `stdio` compliant: emit 0 bytes to `stdout` for notifications lacking `id` (such as `notifications/initialized`), and log diagnostics exclusively to `stderr`.
- Ensure `.kiro/hooks/trace-a11y-gate.json` Stop gate (`scripts/verify-kiro.mjs --stop-gate`) exits `0` with STDOUT JSON `{"decision":"block","reason":...}` on verification failure, while `--pre-task` exits `2`.
