# System Architecture & Technical Specification — EchoTrace: Acoustic Code Sonar

- **Product:** **EchoTrace: Acoustic Code Sonar** (`C7` Primary — `v2` Top-3 Upgrade; **Frankenstein** + **Best Kiro Crew App** + **Best Demo Bonus** + **Overall Top-3**)
- **Workspace & Repo:** Standalone `echotrace/` *(100% clean TypeScript monorepo)*
- **Hosting Topology:** **`1` Hosted Static SPA Unit** (Vite + React + TypeScript + Web Workers on Cloudflare Pages / Vercel at **`$0/mo`** through **Jan 29, 2027**, `0` backend servers, `0` external API keys)
- **Status:** Final Architecture Spec (Stage 3B — aligns `PRD.md`, `RT-01`–`RT-06`, `TOP3-01`–`TOP3-05`, `AGENTS.md`, and `research/sponsor-technology.md`)
- **Owner:** `@c7-architect`
- **Last Updated:** `2026-12-02`

---

## 1. End-to-End System Architecture

EchoTrace is engineered around a single zero-DOM deterministic TypeScript core (`@echotrace/core`) shared identically by **two** execution surfaces:
1. **The Browser Static SPA (`apps/web`):** Runs untrusted TypeScript/JavaScript (`0ms` cold-start AST Worker) and Python (`sys.settrace` Pyodide Worker) inside isolated Web Workers bounded by hard circuit breakers, AND parses real uploaded V8 `.cpuprofile` / Chrome Trace JSON & Node/Python stack logs (`importers.ts`, zero `eval()`), feeding `@echotrace/core` to drive an anomaly-first `AudioContext` synthesizer, a Before/After Diff engine, an `AnalyserNode`-backed **Radial Echolocation Radar**, an **Eyes-Free Challenge Mode (`B`)**, a WAI-ARIA `role="treegrid"` explorer, and a 1-click Kiro **`bugfix.md`** emitter.
2. **The Kiro Toolchain (`packages/mcp` + `scripts/verify-kiro.mjs` + `.kiro/` + `app.json`):** Exposes the exact same `@echotrace/core` AST profiler, `.cpuprofile`/stack importers, anomaly-first sonifier, Before/After diff analyzer, ARIA `treegrid` verifier, and Kiro `bugfix.md` generator over JSON-RPC 2.0 `stdio` (`trace-sonifier` 5-tool MCP), Kiro Power, Kiro Crew (`app.json` + 3 specialist agents), EARS/PBT specs (`PBT-01`–`PBT-08`), and zero-credit `v1` blocking hooks.

```mermaid
flowchart TB
    subgraph BrowserSPA["apps/web (Static Vite + React + TS SPA — 1 Hosted Unit, $0/mo)"]
        Editor["Live Code Editor & Starter Presets\n(TS/JS + Python source strings only)"]
        UI["Cockpit UI\n(Pyodide Pill | Mute Controls | Live aria-live Transcript)"]
        Grid["WAI-ARIA role='treegrid' Explorer\n(Arrow*, Alt+Arrow*, Home/End, Enter/Space)"]
        Sonar["Visual Sonar Waveform & Flame-Radar\n(Canvas/SVG driven by AnalyserNode FFT/TimeData)"]

        subgraph Workers["Sandboxed Execution Workers (RT-01, RT-04)"]
            JSW["js-tracer.worker.ts\n0ms start | TS strip + Acorn AST\nShadows fetch/XHR/WS/importScripts"]
            PYW["pyodide-tracer.worker.ts\nAsync warm 0%->Ready | sys.settrace\nBlocks urllib/http/socket/js bridge"]
        end

        Breaker["Main-Thread Watchdog\n(timeoutMs: 2500 -> Worker.terminate() + Respawn)"]
        Audio["WebAudio DSP Synth\n(Oscillator -> Envelope Gain -> StereoPanner -> Lowpass -> Compressor -> Master Gain -> Analyser -> destination)"]
    end

    subgraph SharedCore["packages/core (@echotrace/core — Zero-DOM Deterministic TypeScript)"]
        AST["Acorn/TS AST Instrumentor\n(enter, exit, loopTick, throw, limit)"]
        Analyzer["Call-Tree & N+1 / Hot-Loop Analyzer\n(depth, selfSteps, totalSteps, loopTicks, isHotspot)"]
        Sched["Mono-Safe Sonification Scheduler\n(baseFrequencyHz, pulseHz, timbre, haltChime)"]
        AriaVal["checkAriaInvariants(tree)\n(aria-level, posinset/setsize, non-flood polite)"]
    end

    subgraph KiroLayer["Load-Bearing Kiro 1.0+ / CLI V3 Surface (RT-05)"]
        MCP["packages/mcp (trace-sonifier stdio MCP)\n.kiro/settings/mcp.json"]
        Power[".kiro/powers/echotrace/\n(plugin.json + SKILL.md + mcp.json)"]
        Crew["Kiro Crew: app.json + agents/*.json\n(trace-profiler, audio-composer, aria-navigator)"]
        Hooks[".kiro/hooks/trace-a11y-gate.json (v1)\nSessionStart | PostFileSave | PreTaskExec (exit 2) | Stop (exit 0 block)"]
        CLI["scripts/verify-kiro.mjs\nnpm run verify:kiro (--offline-fallback)"]
        Specs[".kiro/specs/echotrace/ (EARS + PBT)\n.kiro/steering/*.md"]
    end

    Editor -->|"TS/JS source"| JSW
    Editor -->|"Python source"| PYW
    JSW --> AST
    JSW -->|"Raw TraceEvent[]"| Analyzer
    PYW -->|"Raw TraceEvent[]"| Analyzer
    JSW -.->|"> 2500ms"| Breaker
    PYW -.->|"> 2500ms"| Breaker
    Breaker -.->|"terminate() + respawn"| Workers

    Analyzer -->|"CallTree + Summary"| Sched
    Analyzer -->|"CallTree"| Grid
    Grid -->|"AriaNode[]"| AriaVal
    Sched -->|"SonificationSchedule"| Audio
    Audio -->|"getByteTimeDomainData / Frequency"| Sonar
    Sched -->|"Debounced captions >= 180ms"| UI
    Grid -->|"Step / Replay"| Audio

    MCP --> SharedCore
    CLI --> SharedCore
    Hooks --> CLI
    Power --> MCP
    Crew --> MCP
    Specs --> CLI
```

---

## 2. Monorepo Topology (`echotrace/`)

Zero legacy billing files, Python 2 shims, or parent orchestrator paths exist inside `echotrace/`.

```text
echotrace/
├── .gitignore                          # NEVER ignores .kiro/, .kiro/agents/, .kiro/skills/, app.json, or agents/
├── AGENTS.md                           # Root auto-loaded Kiro contract & safety bounds
├── LICENSE                             # Root MIT License
├── README.md                           # 1-command local run + Kiro trust instructions
├── app.json                            # Kiro Crew App manifest (root)
├── agents/                             # Kiro Crew custom specialist agents (synced with .kiro/agents/)
│   ├── trace-profiler.json
│   ├── audio-composer.json
│   └── aria-navigator.json
├── .kiro/
│   ├── agents/                         # Workspace Kiro IDE / CLI V3 discovered agents
│   │   ├── trace-profiler.json
│   │   ├── audio-composer.json
│   │   └── aria-navigator.json
│   ├── skills/                         # Workspace slash-invokable skills
│   │   ├── echotrace-profiler/SKILL.md
│   │   ├── echotrace-sonar/SKILL.md
│   │   └── echotrace-a11y/SKILL.md
│   ├── settings/
│   │   └── mcp.json                    # Registers trace-sonifier stdio MCP
│   ├── hooks/
│   │   └── trace-a11y-gate.json        # Official v1 schema: SessionStart, PostFileSave, PreTaskExec, Stop
│   ├── powers/
│   │   └── echotrace/
│   │       ├── plugin.json             # agent-plugins.org v1.0.0 manifest
│   │       ├── mcp.json                # Power-scoped MCP launcher with path guard
│   │       ├── mcp-entry.mjs           # Resolves packages/mcp/dist/index.js safely
│   │       └── skills/
│   │           └── echotrace/
│   │               └── SKILL.md        # Dynamic Power skill instructions
│   ├── specs/
│   │   └── echotrace/
│   │       ├── requirements.md         # EARS clauses (WHEN ... THE SYSTEM SHALL ...)
│   │       ├── design.md               # Property-Based Testing (PBT) invariants & maps
│   │       └── tasks.md                # Dependency waves linked to FR/AC/PBT
│   └── steering/
│       ├── product.md                  # inclusion: always (line 1 frontmatter)
│       ├── tech.md                     # inclusion: always
│       ├── structure.md                # inclusion: always
│       └── aria-audio-rules.md         # inclusion: fileMatch (apps/web + packages/core)
├── package.json                        # npm workspaces + "prepare" + "preverify:kiro"
├── tsconfig.base.json                  # Strict ESM + declaration project references
├── scripts/
│   └── verify-kiro.mjs                 # Cross-platform Node gate (--changed, --pre-task, --stop-gate, --offline-fallback)
├── tests/
│   └── e2e/
│       ├── echotrace.spec.ts           # Keyboard-only traversal, circuit breaker, proportionality
│       └── a11y.spec.ts                # @axe-core/playwright (0 critical/serious violations)
├── packages/
│   ├── core/                           # @echotrace/core (zero-DOM TypeScript)
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── types.ts                # Core interfaces & limits (maxSteps: 5000, timeoutMs: 2500, maxProfileBytes: 5 MiB)
│   │   │   ├── instrumentor.ts         # TS type stripping + Acorn AST rewriter
│   │   │   ├── importers.ts            # Pure-TS V8 .cpuprofile / Chrome Trace JSON & Stack-Log parsers (0 eval)
│   │   │   ├── analyzer.ts             # Call-tree builder, N+1/hot-loop detector, summaries
│   │   │   ├── diff.ts                 # Before vs After trace diff engine (step/hotspot/acoustic deltas)
│   │   │   ├── sonifier.ts             # Anomaly-first mono-safe pitch/pulse/timbre/chime scheduler
│   │   │   ├── bugfix-spec.ts          # Deterministic 3-block Kiro bugfix.md spec generator
│   │   │   ├── aria-validator.ts       # checkAriaInvariants(tree) + speech queue validator
│   │   │   └── presets.ts              # Editable TS/Python/A-B diff & real .cpuprofile fixtures
│   │   └── test/
│   │       ├── instrumentor.test.ts
│   │       ├── importers.test.ts       # V8 .cpuprofile, Chrome trace & Node/Python stack log tests
│   │       ├── analyzer.test.ts
│   │       ├── diff-bugfix.pbt.test.ts # Before/After diff & Kiro bugfix.md PBT tests
│   │       ├── sonifier.pbt.test.ts    # fast-check PBT properties
│   │       └── aria-validator.pbt.test.ts
│   └── mcp/                            # @echotrace/mcp (trace-sonifier 5-tool stdio JSON-RPC 2.0)
│       ├── package.json
│       ├── tsconfig.json
│       ├── src/
│       │   ├── index.ts                # Strict stdio framing (silent on notifications)
│       │   ├── schemas.ts              # Zod validation (maxSourceBytes: 131072, maxProfileBytes: 5242880)
│       │   └── tools.ts                # inspect_trace, sonify_hotspots, check_aria_invariants, compare_traces, export_bugfix_spec
│       └── test/
│           └── stdio-handshake.test.ts # Raw child_process JSON-RPC 2.0 compliance tests
└── apps/
    └── web/                            # Vite + React + TS static SPA
        ├── package.json
        ├── vite.config.ts              # Worker bundling + static asset headers
        ├── playwright.config.ts
        ├── index.html
        └── src/
            ├── main.tsx
            ├── App.tsx                 # Acoustic Code Sonar Cockpit
            ├── workers/
            │   ├── js-tracer.worker.ts     # 0ms JS/TS AST sandboxed Worker
            │   ├── pyodide-tracer.worker.ts# Async Pyodide sys.settrace sandboxed Worker
            │   └── worker-manager.ts       # 2500ms watchdog + Worker.terminate() respawn
            ├── audio/
            │   ├── webaudio-engine.ts      # Anomaly-first DSP + Before/After A/B diff playback
            │   └── speech-queue.ts         # Debounced >=180ms polite + speechSynthesis.cancel()
            └── components/
                ├── CodeEditorPane.tsx
                ├── ProfileDropzone.tsx     # Drag-drop / paste .cpuprofile, Chrome Trace & stack logs
                ├── EyesFreeCurtain.tsx     # Toggle 'B' Blindfold Mode veil + keyboard HUD
                ├── DiffCompareBar.tsx      # Compare Run A vs Run B audio + delta metrics
                ├── PyodideStatusPill.tsx
                ├── VisualSonarCanvas.tsx   # Radial Echolocation Radar (AnalyserNode + reduced-motion)
                ├── FlameRadar.tsx          # Call-Stack Flame-Radar synchronized to Audio/Grid
                ├── TraceTreeGrid.tsx       # WAI-ARIA role="treegrid" + full keyboard nav
                ├── BugfixDrawer.tsx        # 1-click Kiro bugfix.md preview / copy / download
                └── LiveTranscript.tsx      # aria-live="polite" caption log + Mute toggles
```

### Root `package.json` Build-Before-Verify Contract

Clean clones running `npm ci` followed immediately by `npm run verify:kiro` (or a Kiro hook firing on first edit) must have compiled `dist/*.js` artifacts ready without manual build steps:

```json
{
  "name": "echotrace-workspace",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "workspaces": ["packages/*", "apps/*"],
  "scripts": {
    "prepare": "npm run build:packages",
    "build:packages": "npm run build --workspace=@echotrace/core --if-present && npm run build --workspace=@echotrace/mcp --if-present",
    "build": "npm run build:packages && npm run build --workspace=apps/web --if-present",
    "dev": "npm run dev --workspace=apps/web",
    "test": "vitest run",
    "test:pbt": "vitest run packages/core/test",
    "test:e2e": "playwright test",
    "preverify:kiro": "npm run build:packages",
    "verify:kiro": "node scripts/verify-kiro.mjs"
  }
}
```

---

## 3. Core Packages & Runtime Design

### 3.1 `packages/core` (`@echotrace/core` — Zero-DOM Deterministic TypeScript)

`@echotrace/core` has **zero** dependencies on `window`, `document`, `AudioContext`, or Node-only `fs`/`process` APIs in its library exports, allowing identical execution inside browser Web Workers, React main thread, Node `stdio` MCP, and CLI gates.

#### Core TypeScript Interfaces (`packages/core/src/types.ts`)

```typescript
export type TraceLanguage = 'typescript' | 'javascript' | 'python';

export type TraceEventKind = 'enter' | 'exit' | 'loopTick' | 'throw' | 'limit';

export interface TraceLimits {
  readonly maxSourceBytes: number; // 131072 (128 KiB)
  readonly maxSteps: number;       // 5000 hard step cap
  readonly timeoutMs: number;      // 2500 wall-clock ceiling
  readonly hotspotLoopThreshold: number; // Default: 8 ticks or >=3x sibling baseline
}

export const DEFAULT_TRACE_LIMITS: TraceLimits = {
  maxSourceBytes: 131_072,
  maxSteps: 5_000,
  timeoutMs: 2_500,
  hotspotLoopThreshold: 8,
};

export interface RawTraceEvent {
  seq: number;
  kind: TraceEventKind;
  name: string;
  line: number;
  column?: number;
  depth: number;
  timestampMs: number;
  detail?: string;
}

export interface CallTreeNode {
  id: string;
  parentId: string | null;
  name: string;
  line: number;
  depth: number;            // 1-indexed (root children start at level 1 in treegrid)
  selfSteps: number;
  totalSteps: number;
  loopTicks: number;
  isHotspot: boolean;       // True when loopTicks >= threshold or N+1 repetition detected
  exception: string | null;
  limitExceeded: boolean;
  children: CallTreeNode[];
}

export interface TraceAnalysisResult {
  language: TraceLanguage;
  totalEvents: number;
  maxDepth: number;
  hotspotCount: number;
  haltedByLimit: boolean;
  hasException: boolean;
  rootNodes: CallTreeNode[];
  hotspotFrames: CallTreeNode[];
  diagnosticSummary: string;
}

export type AudioTimbre = 'sine' | 'triangle' | 'sawtooth';

export interface SonificationCue {
  nodeId: string;
  line: number;               // Source line >= 1 for beat-synced editor/radar/treegrid cursor
  seqStart: number;
  offsetMs: number;
  durationMs: number;
  depth: number;
  baseFrequencyHz: number;
  endFrequencyHz: number;     // Differs from baseFrequencyHz on descending halt chime
  timbre: AudioTimbre;
  pulseCount: number;         // 1 for normal frame; scaled 2..8 for N+1 hot-loop bursts
  pulseRateHz: number;
  stereoPan: number;          // Strictly additive [-0.45, +0.45], never primary signal
  gain: number;               // Bounded [0.05, 0.35] to prevent mono clipping
  isHaltChime: boolean;
  caption: string;            // Live aria-live transcript line
}

export interface SonificationSchedule {
  totalDurationMs: number;
  maxPolyphony: number;       // Hard cap: 3 concurrent voices
  cues: SonificationCue[];
}

export interface AriaTreeRowSpec {
  id: string;
  name: string;
  ariaLevel: number;          // Must be >= 1
  ariaPosInSet: number;       // Must satisfy 1 <= ariaPosInSet <= ariaSetSize
  ariaSetSize: number;        // Sibling count at parent level
  ariaExpanded?: boolean;     // Present iff node has children
  hasChildren: boolean;
  role: 'row';
  cells: ['Frame', 'Depth', 'Hotspot/Ticks', 'Status'];
}

export interface AriaInvariantReport {
  valid: boolean;
  violations: Array<{
    code:
      | 'INVALID_LEVEL'
      | 'INVALID_POSINSET'
      | 'NON_MONOTONIC_DEPTH'
      | 'MISSING_EXPANDED_STATE'
      | 'ASSERTIVE_LIVE_FORBIDDEN'
      | 'LIVE_DEBOUNCE_TOO_SHORT'
      | 'SPEECH_CANCEL_REQUIRED';
    nodeId?: string;
    message: string;
  }>;
}
```

#### Acorn / TypeScript AST Instrumentor (`packages/core/src/instrumentor.ts`)

- **Zero Regex Metrics (`RT-04`, `G4`):** Never counts lines or occurrences of `for`/`while` with regex. Dead or commented code emits `0` events.
- **TypeScript Type Stripping:** Uses `typescript`'s `ts.transpileModule(source, { compilerOptions: { target: ES2022, module: ESNext, removeComments: false, inlineSourceMap: false } })` to strip type annotations while preserving function names and statement structure, then parses the emitted JS with `acorn` (`ecmaVersion: 'latest'`, `locations: true`). Syntax errors throw a structured `InstrumentSyntaxError` (`line`, `column`, `message`) rather than executing partial code.
- **AST Rewriting Rules (`estree-walker`):**
  1. **Functions (`FunctionDeclaration`, `FunctionExpression`, `ArrowFunctionExpression`):** Wraps body in `try { __et.enter(fnName, line); ... } catch (__err) { __et.throw(fnName, line, __err); throw __err; } finally { __et.exit(fnName, line); }`. Expression-body arrow functions (`x => x + 1`) are normalized to block statements (`{ return x + 1; }`) before wrapping.
  2. **Loops (`ForStatement`, `ForInStatement`, `ForOfStatement`, `WhileStatement`, `DoWhileStatement`):** Injects `__et.loopTick(enclosingFn, loopLine);` as the first statement of the loop body (converting single-statement loop bodies to `BlockStatement`).
  3. **Hard Step Guard (`RT-01`):** Every `__et.enter`, `__et.exit`, and `__et.loopTick` increments an internal `steps` counter. Once `steps >= maxSteps` (`5000`), `__et.limit(fnName, line)` appends a terminal `limit` event and throws a sentinel `TraceLimitExceededError` that unwinds cleanly without triggering user `catch` swallows (re-thrown unconditionally if caught inside instrumented `catch` blocks via `if (__err && __err.__isEchoTraceLimit) throw __err;`).

#### Deterministic Call-Tree & N+1 / Hot-Loop Analyzer (`packages/core/src/analyzer.ts`)

- Maintains an explicit call stack from `RawTraceEvent[]` (`enter` pushes `CallTreeNode`, `loopTick` increments `loopTicks` and `selfSteps` on stack top, `throw` attaches `exception`, `limit` marks `limitExceeded = true`, `exit` pops and rolls `totalSteps` into parent).
- **N+1 / Hot-Loop Detection:** Marks `isHotspot = true` when any node satisfies:
  - `loopTicks >= limits.hotspotLoopThreshold` (`>= 8`), **OR**
  - **N+1 Sibling Amplification:** A parent calls the same child `name` sequentially `>= 4` times where each child executes `>= 1` `loopTick` or repeated leaf work (accumulated into sibling hotspot metadata and flagged on both parent and repeated child summary).
- **Diagnostic Summary Generator:** Produces deterministic plain-English summaries consumed by both `aria-live="polite"` captions and `trace-sonifier` MCP output, e.g.:
  - `"Traced 148 steps across depth 4. Hotspot: fetchUserOrders (24 loop ticks) at line 12."`
  - `"Halted at step 5000: TraceLimitExceeded in loop(n) at depth 64, line 2."`

#### Multi-Axis Mono-Safe Sonification Scheduler & Pitch/Sonar Math (`packages/core/src/sonifier.ts`)

Designed specifically for **100% mono laptop speaker and YouTube compression legibility (`RT-02`, `NFR-003`)** with zero WebAudio dependencies in `@echotrace/core`:

1. **Axis 1 — Recursion Depth -> Monotonic Pentatonic Pitch (`baseFrequencyHz(depth)`):**
   - Uses a C-minor pentatonic scale anchored at `C4 = 261.63 Hz` across semitone offsets `[0, 3, 5, 7, 10]` per octave, guaranteeing **strictly monotonic increase** (`depth(b) > depth(a) => baseFrequencyHz(b) > baseFrequencyHz(a)`) even at deep recursion (`depth 1..64`):
     $$\text{PENTATONIC\_SEMITONES} = [0, 3, 5, 7, 10]$$
     $$\text{octave}(d) = \left\lfloor \frac{\max(0, d - 1)}{5} \right\rfloor, \quad \text{degree}(d) = (d - 1) \bmod 5$$
     $$\text{semitones}(d) = \min\big(48,\; 12 \cdot \text{octave}(d) + \text{PENTATONIC\_SEMITONES}[\text{degree}(d)]\big)$$
     $$\text{baseFrequencyHz}(d) = 261.63 \times 2^{\text{semitones}(d) / 12}$$
   - For `depth > 21` (where `48` semitones would saturate at `4186 Hz` if clamped), add a deterministic micro-step `+ 2 * (d - 21)` Hz capped safely below `6000 Hz` so `depth(b) > depth(a) => baseFrequencyHz(b) > baseFrequencyHz(a)` holds universally for all `d >= 1` in PBT!
   - **Sample Values:** `d=1 -> 261.63 Hz (C4)`, `d=2 -> 311.13 Hz (Eb4)`, `d=3 -> 349.23 Hz (F4)`, `d=4 -> 392.00 Hz (G4)`, `d=5 -> 466.16 Hz (Bb4)`, `d=6 -> 523.25 Hz (C5)`.
2. **Axis 2 — Anomaly-First Restraint & Hot-Loop Pulse (`TOP3-01`):**
   - **Healthy Shallow Frames (`!isHotspot && !exception && !limitExceeded && depth <= 2`):** Kept whisper-quiet (`timbre = 'sine'`, `pulseCount = 1`, `gain <= 0.12`, short `45 ms` pluck) so healthy code never produces noisy MIDI clutter.
   - **Mid-Depth Recursion (`!isHotspot && depth >= 3`):** Shifts cleanly to warm `'triangle'` (`gain: 0.14..0.20`).
   - **Hotspot / N+1 Frames (`isHotspot`):** Shifts to `'sawtooth'` (`gain: 0.24..0.34`, routed through `2400 Hz` lowpass), with pulse count and pulse rate scaling proportionally with `loopTicks`:
     $$\text{pulseCount}(t) = \min\big(8,\; 2 + \lfloor \log_2(\max(1, t)) \rfloor\big)$$
     $$\text{pulseRateHz}(t) = \min\big(18,\; 4 + 0.5 \cdot \min(t, 28)\big)$$
   - When the user changes a loop bound from `12` to `4` (`AC-002`), `loopTicks` drops from `12` (`pulseCount: 5, pulseRateHz: 10`) to `4` (`pulseCount: 1`, soft baseline), producing an unmistakable acoustic contrast.
3. **Axis 3 — Exception / Circuit-Breaker Halt -> Descending Discordant Chime:**
   - Triggers a 2-step descending tritone/minor-second sweep (`466.16 Hz -> 329.63 Hz` tritone + `277.18 Hz` tail over `320 ms`, `timbre = 'sawtooth'`, `gain: 0.34`, `isHaltChime = true`).
4. **Additive Stereo Pan & Polyphony Guard:**
   - `stereoPan = clamp((siblingIndex / max(1, siblingCount - 1) - 0.5) * 0.9, -0.45, 0.45)` — purely decorative; muting panning or downmixing `(L + R) * 0.5` preserves 100% of pitch, timbre, pulse rate, and halt chime cues.
   - `maxPolyphony = 3` concurrent voices prevents distortion/clipping on mono speakers.

#### Pure-TS Profile & Stack-Trace Importers (`packages/core/src/importers.ts`)
- **`parseCpuProfile(rawJson)` (`FR-014`):** Parses standard V8 `.cpuprofile` (`{ nodes, samples, timeDeltas }`) AND Chrome DevTools `traceEvents` arrays strictly via `JSON.parse()` (zero `eval()`, `maxProfileBytes: 5_242_880` = `5 MiB`), constructing a `CallTreeNode[]` capped at `5000` nodes where sample hit weight maps to `selfSteps` / `loopTicks` and nodes exceeding `>= 15%` of total samples (or high recursive repetition) trigger `isHotspot = true`.
- **`parseStackTraceLog(rawText)` (`FR-014`):** Extracts structured frames from Node.js (`at fn (file:line:col)`), Python (`File "...", line N, in fn`), Vitest, and Pytest logs, collapsing consecutive repeated frames into `loopTicks` / `isHotspot` and extracting exception messages into `exception` halt cues.

#### Before/After Trace Diff & Kiro `bugfix.md` Emitter (`packages/core/src/diff.ts`, `bugfix-spec.ts`)
- **`diffTraces(before, after)` (`FR-013`):** Computes deterministic deltas (`stepDelta`, `stepDeltaPct`, `hotspotDelta`, `maxDepthDelta`, `haltedResolved`, `summary`), powering sequential `Run A -> 300ms pause -> Run B` playback.
- **`generateBugfixSpec(analysis, featureSlug?)` (`FR-016`):** Emits valid Kiro Bugfix Spec Markdown containing `## Current Behavior (Defect)`, `## Expected Behavior (Correct)`, and `## Unchanged Behavior (Regression Prevention)` (`SHALL CONTINUE TO`), populated with exact observed frame names, lines, `depth`, `loopTicks`, and hotspot metrics.

#### ARIA Invariants Validator (`packages/core/src/aria-validator.ts`)

`checkAriaInvariants(tree: CallTreeNode[], config?: { livePoliteness?: string; debounceMs?: number; cancelsSpeech?: boolean }): AriaInvariantReport` verifies:
- Every row has `ariaLevel >= 1` and `ariaLevel === node.depth` (monotonic tree depth).
- Sibling sets satisfy `1 <= ariaPosInSet <= ariaSetSize` and `ariaSetSize === siblings.length` without gaps or duplicates.
- Any node with `children.length > 0` explicitly exposes boolean `ariaExpanded`; leaf nodes omit `ariaExpanded`.
- `livePoliteness` is strictly `'polite'` (rejects `'assertive'` with `ASSERTIVE_LIVE_FORBIDDEN`), `debounceMs >= 180` (`LIVE_DEBOUNCE_TOO_SHORT`), and `cancelsSpeech === true` (`SPEECH_CANCEL_REQUIRED`).

---

### 3.2 `packages/mcp` (`trace-sonifier` Stdio MCP Server)

Registered at `.kiro/settings/mcp.json` (and exposed via `.kiro/powers/echotrace/`).

- **JSON-RPC 2.0 `stdio` Compliance (`FR-010`, `AC-010`):**
  - Reads newline-delimited JSON-RPC 2.0 frames from `process.stdin`.
  - All internal warnings/debug logs go strictly to `process.stderr` — **never** `console.log` to `process.stdout`.
  - **`initialize`:** Returns `{ jsonrpc: "2.0", id, result: { protocolVersion: "2024-11-05", capabilities: { tools: {} }, serverInfo: { name: "trace-sonifier", version: "1.0.0" } } }`.
  - **Notifications (requests lacking `"id"`, e.g., `notifications/initialized`):** Processed silently with **0 bytes written to `stdout`**.
  - **`tools/list` & `tools/call`:** Validates all inputs with **Zod** (`maxSourceBytes: 131072`, `maxSteps: 5000`, `timeoutMs: 2500`). Returns `{ content: [{ type: "text", text: JSON.stringify(payload) }], isError: false }` (or `isError: true` on invalid syntax/schema errors without crashing the server).

#### MCP Tool Contracts (`packages/mcp/src/tools.ts`)

1. **`inspect_trace`**:
   - Input (Zod): `{ language: z.enum(['typescript', 'javascript', 'python', 'cpuprofile', 'stacklog']), source: z.string().min(1).max(5_242_880), maxSteps: z.number().int().min(1).max(5000).default(5000), timeoutMs: z.number().int().min(50).max(2500).default(2500) }` *(code languages enforce `<= 131_072` bytes)*.
   - Behavior: Runs `@echotrace/core` JS/TS AST instrumentation inside a Node `vm` sandbox (or `parseCpuProfile` / `parseStackTraceLog`, or local Python `sys.settrace` subprocess) and returns `TraceAnalysisResult`.
2. **`sonify_hotspots`**:
   - Input (Zod): `{ analysis: TraceAnalysisSchema } | { language, source, maxSteps?, timeoutMs? }`.
   - Behavior: Computes deterministic anomaly-first `SonificationSchedule` via `@echotrace/core`.
3. **`check_aria_invariants`**:
   - Input (Zod): `{ tree: CallTreeNodeArraySchema, livePoliteness: z.string().default('polite'), debounceMs: z.number().default(180), cancelsSpeech: z.boolean().default(true) }`.
   - Behavior: Executes `checkAriaInvariants()` and returns `AriaInvariantReport` (`{ valid, violations }`).
4. **`compare_traces`** (`FR-013`):
   - Input (Zod): `{ before: TraceInputOrAnalysisSchema, after: TraceInputOrAnalysisSchema }`.
   - Behavior: Runs `diffTraces()` across Run A & Run B and returns step/hotspot/depth/halt deltas plus acoustic comparison summary.
5. **`export_bugfix_spec`** (`FR-016`):
   - Input (Zod): `{ analysis: TraceAnalysisSchema } | { language, source, featureSlug?: z.string() }`.
   - Behavior: Runs `generateBugfixSpec()` to output a valid 3-block Kiro `bugfix.md` specification anchored to the detected hotspot/limit failure.

---

### 3.3 `scripts/verify-kiro.mjs` (`npm run verify:kiro`)

`scripts/verify-kiro.mjs` is a standalone, cross-platform Node verification script that checks `.kiro/` schemas immediately on Wave 0 and exercises `@echotrace/core` / `@echotrace/mcp` builds (built via `"prepare"` on `npm ci` and `"preverify:kiro"`) once Wave 1+ compiles `packages/*/dist`.

| CLI Flag / Hook Trigger | Trigger Source | Checks Executed | Failure Exit & Output Contract |
|---|---|---|---|
| `--changed` | `PostFileSave` hook (`^(apps|packages)/.*\.(ts|tsx|py)$`) | Parses STDIN hook payload (`filePath` if present), runs `@echotrace/core` tests + AST/ARIA/sonifier sanity on changed target. | Exit **`1`** / STDERR concise diagnostic (`0` Kiro credits). |
| `--pre-task` | `PreTaskExec` hook | Validates `.kiro/` + `app.json` + `agents/*.json` schemas, `@echotrace/core` PBT invariants (bounded termination, pitch monotonicity, ARIA invariants), and MCP stdio compliance. | Exit **`2`** (physically blocks Kiro spec task execution) + STDERR diagnostic. |
| `--stop-gate` | `Stop` hook | Runs full schema + core invariant + `checkAriaInvariants` + built-artifact parity gate. | Exits **`0`** emitting exact STDOUT JSON `{"decision":"block","reason":"..."}` to force another turn until fixed. |
| *(default)* / `--offline-fallback` | `npm run verify:kiro -- --offline-fallback` & CI | Runs complete offline verification: schema validation, `vitest` unit + PBT suites, MCP handshake harness, JS/TS AST worker parity, and local Python `sys.settrace` parity (gracefully skips only if `python3` absent on runner while keeping JS/TS/PBT/ARIA 100% strict). | Exit **`2`** on any invariant or schema violation; Exit **`0`** on clean pass. |

---

### 3.4 `apps/web` (Vite + React + TS + Isolated Web Workers SPA)

#### Dual Worker Architecture (`RT-01`, `RT-04`)

1. **`js-tracer.worker.ts` (`0ms` cold-start):**
   - Bundled statically via Vite `?worker`.
   - Imports `@echotrace/core`'s `instrumentSource()` + `DEFAULT_TRACE_LIMITS`.
   - Executes instrumented JS inside a shadowed scope where `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator`, `importScripts`, `self`, `globalThis`, `postMessage`, and `close` are shadowed as `undefined` / throwing `SecurityError("Network and Worker host APIs are disabled in EchoTrace sandbox")`.
   - Enforces `maxSteps: 5000` inside `__et` AND checks `performance.now() - startMs > timeoutMs` inside loop/entry hooks.
2. **`pyodide-tracer.worker.ts` (Background-Warmed):**
   - Starts loading Pyodide asynchronously immediately after React mounts (zero main-thread block), posting `{ type: 'status', state: 'warming', progressPct }` -> `{ type: 'status', state: 'ready' }` (or `'offline'` if offline/blocked) to `PyodideStatusPill`.
   - Before executing any user script, runs a one-time bootstrap script installing network/DOM blocks (`sys.modules['urllib'] = None`, `sys.modules['urllib.request'] = None`, `sys.modules['http'] = None`, `sys.modules['socket'] = None`, `sys.modules['js'] = None`, `sys.modules['pyodide_js'] = None`) and configures a `sys.settrace` hook that records `'call'`, `'line'`, `'return'`, and `'exception'` events up to `maxSteps: 5000`, raising `EchoTraceLimitError` on overflow.
3. **Main-Thread Watchdog (`worker-manager.ts`):**
   - Starts a `setTimeout(..., 2500)` timer for every trace run. If a tight native/unyielding loop delays Worker response past `2500 ms`, the main thread calls `worker.terminate()`, emits a synthetic `TraceLimitExceeded` frame at step `5000` (`timeoutMs: 2500`), triggers the descending discordant halt chime, and respawns a fresh clean Worker automatically.

#### Real WebAudio DSP Synth + Visual Sonar (`RT-02`, `FR-006`, `FR-007`)

- **Signal Chain (as implemented in `buildGraph` / `scheduleVoice`):** each voice is `OscillatorNode` (`sine` / `triangle` / `sawtooth`) -> `GainNode` (envelope preventing clicks) -> `StereoPannerNode` (additive pan only, clamped to `[-0.45, +0.45]`). Voices share one bus: `BiquadFilterNode` (`lowpass`, `2400 Hz`, softens sawtooth harshness on mono speakers) -> `DynamicsCompressorNode` -> `masterGainNode` -> `AnalyserNode` (`fftSize = 1024`) -> `audioCtx.destination`.
- **Analyser after master:** the `AnalyserNode` sits after `masterGainNode` so `Mute All Audio` flattens the radar by itself. The canvas has no separate "muted" flag and never fakes motion.
- **Polyphony cap (`MAX_VOICES = 3`):** every voice (each pulse of a sawtooth burst, each single cue, each keyboard earcon) is admitted through `planVoices()` in `webaudio-engine.ts`. Voices are admitted by priority (halt chime, then sawtooth, then healthy sine / triangle), then start time. A voice is dropped if it would push the simultaneous count above `3`. Voices already scheduled are never preempted, and a shared `VoiceLedger` makes `play()` and `playCue()` share the one cap. `engine.voiceStats` reports `{ scheduled, dropped, peak }` (`peak <= 3`).
- **Visual Sonar Waveform (`VisualSonarCanvas.tsx`):** `requestAnimationFrame` reads `analyser.getByteTimeDomainData()` and `analyser.getByteFrequencyData()` directly from the live `AnalyserNode`. Toggling `Mute All Audio` ramps `masterGainNode` cleanly to `0.0` (visually flattening the waveform), and changing pitch/pulse density alters waveform oscillation frequency and amplitude peaks in real time. Under `@media (prefers-reduced-motion: reduce)`, renders stepped peak bars updated at `4 Hz` instead of high-frequency continuous motion.
- **Call-Stack Flame-Radar (`FlameRadar.tsx`):** Renders concentric/horizontal depth bands synchronized with the active `treegrid` row (`aria-activedescendant`) and highlights `isHotspot` frames in high-contrast amber/crimson with pattern fills (never color-only).

#### Semantic WAI-ARIA `role="treegrid"` & Speech Queue (`RT-03`, `FR-008`, `FR-009`)

- **`TraceTreeGrid.tsx`:**
  - Container uses `role="treegrid"` and `aria-label="Execution Trace Call Tree"`, with `aria-activedescendant` (or roving `tabindex={0}` on the focused `role="row"`).
  - Each visible frame row renders `role="row"`, `aria-level={row.ariaLevel}`, `aria-posinset={row.ariaPosInSet}`, `aria-setsize={row.ariaSetSize}`, and `aria-expanded={row.hasChildren ? isExpanded : undefined}`, containing `4` `role="gridcell"` columns (`Frame`, `Depth`, `Hotspot / Ticks`, `Status`).
  - **Keyboard Map:**
    - `ArrowDown` / `ArrowUp`: Next / previous visible row + plays single-node earcon + schedules debounced polite summary.
    - `ArrowRight`: Expands collapsed parent row (`aria-expanded="true"`), or moves into first child / next column cell.
    - `ArrowLeft`: Collapses expanded parent row (`aria-expanded="false"`), or jumps to parent row.
    - `Alt+ArrowUp`: Jumps directly to parent frame.
    - `Alt+ArrowDown`: Jumps directly to next hotspot (`isHotspot === true`) or next sibling frame.
    - `Home` / `End`: Jumps to first / last visible row.
    - `Enter` / `Space`: Toggles expand/collapse and replays the focused frame's WebAudio signature.
- **`speech-queue.ts`:**
  - Debounces `aria-live="polite"` transcript updates by **`180 ms`** (`>= 180 ms`), ensuring `20` rapid keystrokes in `2.0 s` emit only the final settled diagnostic summary.
  - Calls `window.speechSynthesis?.cancel()` before any optional Web Speech utterance.
  - Exposes explicit single-click / keyboard-accessible toggles: **Speech On/Off** (`S`) and **`Mute All Audio`** (`M`). Speech is opt-in: it starts Off (Earcons Only, text in the polite live region only), so EchoTrace never talks over NVDA or VoiceOver. `S` turns spoken output on; turning it Off, or pressing `M`, cancels any utterance in flight.

---

## 4. Security Sandbox & Isolation Matrix (`RT-04`, `NFR-004`)

| Attack Vector / Escape Surface | JS/TS AST Worker Mitigation | Pyodide `sys.settrace` Worker Mitigation | Main-Thread / Host Guarantee |
|---|---|---|---|
| `eval()` / `new Function()` on DOM `window` | Forbidden (`0` calls in `apps/web`). Execution happens exclusively inside dedicated Web Worker. | Execution happens inside dedicated WASM Worker. | `window` and `document` are structurally unreachable from Worker scopes (`AC-004`). |
| Outbound Network (`fetch`, `XHR`, `WebSocket`, `EventSource`, `urllib`, `socket`) | Shadowed inside instrumented function wrapper (`undefined` / throws `SecurityError`); `importScripts` shadowed. | `sys.modules['urllib']`, `urllib.request`, `http`, `socket` poisoned (`None`) prior to user execution. | `0` outbound network requests emitted during untrusted trace runs (`AC-004`). |
| Pyodide `js` DOM / `window` Bridge | N/A | `sys.modules['js'] = None` and `sys.modules['pyodide_js'] = None` prior to user execution. | Prevents Python `import js; js.alert(1)` escape (`AC-004`). |
| Infinite Recursion / `while (true)` DoS | AST `maxSteps: 5000` throws non-catchable `TraceLimitExceededError` + `2500 ms` Worker timer check. | `sys.settrace` step counter raises `EchoTraceLimitError` at `5000` steps. | Main-thread `2500 ms` watchdog executes `worker.terminate()` and respawns a clean Worker (`AC-003`). |
| Oversized Source Payload | Zod / input guard caps source at `maxSourceBytes: 131072` (128 KiB). | Same `131072` byte cap before passing to Pyodide. | Prevents AST parser or WASM heap exhaustion. |
| MCP Stdout Injection / Framing Corruption | N/A | N/A | `packages/mcp` serializes strictly with `JSON.stringify` over stdout, sends diagnostics to stderr, and emits `0` bytes on JSON-RPC notifications (`AC-010`). |

---

## 5. Exact Kiro Schemas (Verified Against `research/sponsor-technology.md`)

All configurations below reside inside standalone `echotrace/` and conform strictly to Kiro 1.0+ / CLI V3 documentation.

### 5.1 `.kiro/hooks/trace-a11y-gate.json` (`"version": "v1"`)

Uses `"version": "v1"`, PascalCase `"trigger"`, regex `"matcher"`, and cross-platform `"type": "command"` (`node` scripts consuming **`0` Kiro credits**, safe on Windows `execute_pwsh` and Linux/macOS `execute_bash`). Combines `SessionStart` (`exit 0` context injector), `PostFileSave` (agent edits only), blocking `PreTaskExec` (`exit 2`), and `Stop` (`exit 0` + STDOUT JSON `{"decision":"block","reason":"..."}`).

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "echotrace-post-save-gate",
      "description": "Runs fast @echotrace/core AST, sonification, and ARIA invariant checks when a Kiro agent saves TS/TSX/Python files.",
      "enabled": true,
      "trigger": "PostFileSave",
      "matcher": "^(apps|packages)/.*\\.(ts|tsx|py)$",
      "timeout": 60,
      "action": {
        "type": "command",
        "command": "node scripts/verify-kiro.mjs --changed"
      }
    },
    {
      "name": "echotrace-pre-task-gate",
      "description": "Blocks spec task execution (exit 2) if Kiro schemas, circuit-breaker limits, monotonic pitch, or ARIA treegrid invariants are broken.",
      "enabled": true,
      "trigger": "PreTaskExec",
      "timeout": 60,
      "action": {
        "type": "command",
        "command": "node scripts/verify-kiro.mjs --pre-task"
      }
    },
    {
      "name": "echotrace-stop-gate",
      "description": "Emits JSON block decision on STDOUT if invariant or schema verification fails at turn end.",
      "enabled": true,
      "trigger": "Stop",
      "timeout": 60,
      "action": {
        "type": "command",
        "command": "node scripts/verify-kiro.mjs --stop-gate"
      }
    }
  ]
}
```

### 5.2 `.kiro/settings/mcp.json`

Placed strictly at `.kiro/settings/mcp.json` (never repo root). Requires workspace trust in Kiro IDE for `autoApprove` to operate without manual prompts.

```json
{
  "mcpServers": {
    "trace-sonifier": {
      "command": "node",
      "args": ["packages/mcp/dist/index.js"],
      "env": {
        "ECHOTRACE_OFFLINE_FALLBACK": "1"
      },
      "disabled": false,
      "autoApprove": [
        "inspect_trace",
        "sonify_hotspots",
        "check_aria_invariants",
        "compare_traces",
        "export_bugfix_spec"
      ]
    }
  }
}
```

### 5.3 `.kiro/powers/echotrace/` (`plugin.json`, `mcp.json`, `mcp-entry.mjs`, `skills/echotrace/SKILL.md`)

> **Workspace-Root vs. Power-Relative `"args"` Path Check:**
> Workspace `.kiro/settings/mcp.json` resolves `"args": ["packages/mcp/dist/index.js"]` relative to the workspace root. However, a Kiro Power under `.kiro/powers/echotrace/mcp.json` may be launched with `cwd` set to either the workspace root OR the Power directory (or an installed cache copy outside the workspace). To guarantee zero `MODULE_NOT_FOUND` failures in both IDE and CLI V3, `.kiro/powers/echotrace/mcp.json` uses a Power-local launcher `mcp-entry.mjs` (or checks workspace-root `packages/mcp/dist/index.js` vs Power-relative `../../../packages/mcp/dist/index.js` via `import.meta.url`), and `packages/cli` asserts both paths resolve cleanly during `npm run verify:kiro`.

#### `.kiro/powers/echotrace/plugin.json`
```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json",
  "name": "echotrace",
  "version": "1.0.0",
  "description": "Execution trace profiler, mono-safe WebAudio sonification scheduler, and WAI-ARIA treegrid invariant auditor powered by @echotrace/core.",
  "author": {
    "name": "EchoTrace"
  },
  "keywords": [
    "trace",
    "profiler",
    "sonification",
    "webaudio",
    "treegrid",
    "aria",
    "accessibility",
    "n+1"
  ]
}
```

#### `.kiro/powers/echotrace/mcp.json`
```json
{
  "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json",
  "mcpServers": {
    "trace-sonifier": {
      "command": "node",
      "args": ["mcp-entry.mjs"]
    }
  }
}
```

#### `.kiro/powers/echotrace/mcp-entry.mjs` *(Path-Resolution Guard)*
```javascript
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const powerDir = dirname(fileURLToPath(import.meta.url));
const candidates = [
  resolve(process.cwd(), 'packages/mcp/dist/index.js'),
  resolve(powerDir, '../../../packages/mcp/dist/index.js'),
];

const target = candidates.find((p) => existsSync(p));
if (!target) {
  process.stderr.write(
    `[echotrace power] Missing compiled MCP server. Run "npm run build:packages". Checked: ${candidates.join(', ')}\n`
  );
  process.exit(2);
}

await import(pathToFileURL(target).href);
```

#### `.kiro/powers/echotrace/skills/echotrace/SKILL.md`
```markdown
---
name: echotrace
description: Profile TypeScript/JavaScript or Python execution traces, compute mono-safe sonification schedules, and validate WAI-ARIA treegrid accessibility invariants using the trace-sonifier MCP server.
---

# EchoTrace Power Skill

Use the `power-echotrace-trace-sonifier` MCP tools whenever analyzing execution bottlenecks, recursion depth, N+1 loops, sonification mappings, or `role="treegrid"` accessibility trees:

1. **`inspect_trace`**: Pass `{ language, source, maxSteps: 5000, timeoutMs: 2500 }` to obtain deterministic call-tree metrics (`depth`, `loopTicks`, `isHotspot`, `limitExceeded`, `diagnosticSummary`).
2. **`sonify_hotspots`**: Pass `{ language, source }` or an existing analysis object to generate the mono-safe `SonificationSchedule` (pentatonic depth pitch, sawtooth N+1 pulse density, descending discordant halt chime).
3. **`check_aria_invariants`**: Pass serialized `treegrid` rows plus `{ livePoliteness, debounceMs, cancelsSpeech }` to verify `aria-level >= 1`, `1 <= ariaPosInSet <= ariaSetSize`, monotonic depth, and non-flood `aria-live="polite"` hygiene.

Always preserve `@echotrace/core` limits (`maxSteps: 5000`, `timeoutMs: 2500`, `maxSourceBytes: 131072`) and never bypass `npm run verify:kiro`.
```

### 5.4 Kiro Crew App (`app.json` + `agents/*.json` + `.kiro/agents/*.json`)

Every custom agent appears identically in `agents/*.json` (for Crew `app.json`) and `.kiro/agents/*.json` (for Kiro IDE/CLI V3 workspace discovery), sets `"includeMcpJson": true` and `"includePowers": true`, declares V3 `"permissions.rules"`, and lists explicit steering + `skill://` resources (`file://AGENTS.md`, `file://.kiro/steering/**/*.md`, `skill://.kiro/skills/*/SKILL.md`). See the live files in `app.json`, `agents/`, and `.kiro/agents/`.

#### `app.json`
```json
{
  "name": "echotrace",
  "version": "1.0.0",
  "displayName": "EchoTrace",
  "description": "Multi-agent execution profiler, mono-safe WebAudio sonification composer, and WAI-ARIA treegrid accessibility verifier built on @echotrace/core.",
  "license": "MIT",
  "tags": ["accessibility", "profiler", "webaudio", "treegrid", "mcp", "kiroween"],
  "mcpServers": {
    "trace-sonifier": {
      "command": "node",
      "args": ["packages/mcp/dist/index.js"],
      "disabled": false,
      "autoApprove": [
        "inspect_trace",
        "sonify_hotspots",
        "check_aria_invariants",
        "compare_traces",
        "export_bugfix_spec"
      ]
    }
  },
  "agents": [
    "agents/trace-profiler.json",
    "agents/audio-composer.json",
    "agents/aria-navigator.json"
  ]
}
```

#### `agents/trace-profiler.json`
```json
{
  "name": "trace-profiler",
  "description": "Profiles JS/TS AST and Python sys.settrace execution, verifies maxSteps/timeoutMs circuit breakers, and detects N+1 hot loops via trace-sonifier MCP.",
  "prompt": "You are the EchoTrace Profiler specialist. Use trace-sonifier.inspect_trace on target snippets and packages/core instrumentor code. Enforce maxSteps=5000, timeoutMs=2500, zero main-thread eval(), and zero outbound Worker network access.",
  "tools": ["read", "write", "shell", "@trace-sonifier/inspect_trace"],
  "resources": [
    "file://.kiro/steering/**/*.md"
  ]
}
```

#### `agents/audio-composer.json`
```json
{
  "name": "audio-composer",
  "description": "Designs and verifies mono-safe WebAudio sonification mappings (depth->pentatonic pitch, N+1->sawtooth pulse density, halt->discordant chime) and AnalyserNode Sonar parity.",
  "prompt": "You are the EchoTrace Audio Composer specialist. Use trace-sonifier.sonify_hotspots to verify strict pitch-to-depth monotonicity, bounded polyphony (<=3), and mono laptop speaker legibility paired with AnalyserNode visual sonar.",
  "tools": ["read", "write", "shell", "@trace-sonifier/sonify_hotspots"],
  "resources": [
    "file://.kiro/steering/**/*.md"
  ]
}
```

#### `agents/aria-navigator.json`
```json
{
  "name": "aria-navigator",
  "description": "Audits WAI-ARIA role='treegrid' structure, keyboard traversal (Arrow*, Alt+Arrow*, Home/End), debounced aria-live='polite' speech hygiene, and axe-core compliance.",
  "prompt": "You are the EchoTrace ARIA Navigator specialist. Use trace-sonifier.check_aria_invariants and Playwright/axe-core checks to enforce aria-level >= 1, aria-posinset <= aria-setsize, >= 180ms live debounce, speechSynthesis.cancel(), and 0 critical/serious axe violations.",
  "tools": ["read", "write", "shell", "@trace-sonifier/check_aria_invariants"],
  "resources": [
    "file://.kiro/steering/**/*.md"
  ]
}
```

### 5.5 `.kiro/steering/*.md` (Frontmatter Strictly Line 1)

#### `.kiro/steering/product.md`
```markdown
---
inclusion: always
---

# EchoTrace Product Rules

- EchoTrace is a non-visual execution profiler and screen-reader trace microscope for blind, low-vision, and eyes-free developers.
- Never frame EchoTrace as a horror sound-effect toy; every audio cue encodes deterministic diagnostic telemetry (depth -> harmonic pitch, N+1 loop -> sawtooth pulse density, exception/limit -> descending discordant chime).
- Never ship canned trace JSONs, regex line counters, or CSS-fake waveforms. All presets must execute live through the Web Worker tracers and WebAudio `AnalyserNode`.
```

#### `.kiro/steering/tech.md`
```markdown
---
inclusion: always
---

# EchoTrace Technical Standards

- Share `@echotrace/core` (`packages/core`) as the single source of truth across `apps/web`, `packages/mcp`, and `scripts/verify-kiro.mjs`.
- Keep `@echotrace/core` 100% DOM-free and Node-free in its library exports.
- Enforce `maxSourceBytes: 131072`, `maxSteps: 5000`, and `timeoutMs: 2500` across both JS/TS AST and Pyodide `sys.settrace` Workers, backed by `Worker.terminate()` respawn.
- Keep `packages/mcp` (`trace-sonifier`) strictly JSON-RPC 2.0 `stdio` compliant: emit zero stdout bytes for notifications lacking `id`, and log diagnostics exclusively to `stderr`.
```

#### `.kiro/steering/structure.md`
```markdown
---
inclusion: always
---

# EchoTrace Repository Structure

- Workspace layout: `packages/core`, `packages/mcp`, `apps/web`, `tests/e2e`, `scripts/verify-kiro.mjs`, `app.json`, `agents/*.json`, `.kiro/`.
- Root `package.json` `"prepare"` and `"preverify:kiro"` MUST build `packages/{core,mcp}/dist` so clean clones run `npm run verify:kiro` immediately after `npm ci`.
- Maintain clean-room repository hygiene: zero legacy billing stubs, zero Python 2 compatibility shims, and never add `.kiro/` or `app.json` to `.gitignore`.
```

#### `.kiro/steering/aria-audio-rules.md`
```markdown
---
inclusion: fileMatch
fileMatchPattern:
  - "apps/web/src/**/*"
  - "packages/core/src/**/*"
---

# WAI-ARIA Treegrid & Mono-Safe Audio Rules

- Trace tables MUST use semantic `role="treegrid"` with `role="row"`, `role="gridcell"`, `aria-level`, `aria-expanded` (parents only), `aria-setsize`, `aria-posinset`, and `aria-activedescendant` or roving `tabindex`.
- Support full keyboard traversal (`ArrowUp/Down/Left/Right`, `Alt+ArrowUp/Down/Left/Right`, `Home`, `End`, `Enter`, `Space`).
- Use `aria-live="polite"` only with `>= 180 ms` debouncing; forbid `aria-live="assertive"` step flooding. Always call `window.speechSynthesis?.cancel()` before speaking a new summary.
- Keep `StereoPannerNode` strictly additive (`[-0.45, +0.45]`) and cap oscillator polyphony at `<= 3` so mono downmixes remain distortion-free.
```

### 5.6 EARS Specs (`.kiro/specs/echotrace/{requirements,design,tasks}.md`)

#### `.kiro/specs/echotrace/requirements.md` *(EARS Notation)*
```markdown
# Requirements — EchoTrace

## R1: Instant JS/TS AST Worker Execution (FR-001, FR-004)
- **REQ-01.1:** WHEN TypeScript or JavaScript source is submitted for tracing, THE SYSTEM SHALL strip TypeScript types, rewrite functions and loops via real AST traversal inside an isolated Web Worker, and emit `enter`, `exit`, `loopTick`, `throw`, and `limit` events in under 100 ms for starter traces.
- **REQ-01.2:** WHEN user JS/TS code references `fetch`, `XMLHttpRequest`, `WebSocket`, `EventSource`, `navigator`, or `importScripts`, THE SYSTEM SHALL block access inside the Worker without issuing any outbound network request or mutating `window`.

## R2: Background Pyodide `sys.settrace` & Circuit Breaker (FR-002, FR-003)
- **REQ-02.1:** WHEN the web application loads, THE SYSTEM SHALL warm the Pyodide Web Worker asynchronously without blocking the UI thread and update an accessible status pill from `Warming` to `Ready`.
- **REQ-02.2:** WHEN JS/TS or Python execution exceeds `maxSteps = 5000` or `timeoutMs = 2500`, THE SYSTEM SHALL halt execution, emit a `TraceLimitExceeded` terminal frame, and invoke `Worker.terminate()` plus clean Worker respawn if tight-looped past 2500 ms.

## R3: Mono-Safe Multi-Axis Sonification & Visual Sonar (FR-006, FR-007)
- **REQ-03.1:** WHEN call depth `b` exceeds call depth `a`, THE SYSTEM SHALL assign a strictly higher pentatonic frequency (`baseFrequencyHz(b) > baseFrequencyHz(a)`).
- **REQ-03.2:** WHEN a frame exceeds `hotspotLoopThreshold = 8` loop ticks or triggers N+1 sibling amplification, THE SYSTEM SHALL modulate timbre to `sawtooth` and scale rhythmic `pulseCount` and `pulseRateHz` monotonically with loop activity.
- **REQ-03.3:** WHEN an exception or `TraceLimitExceeded` occurs, THE SYSTEM SHALL synthesize a descending discordant halt chime and update the `AnalyserNode`-backed Visual Sonar Waveform and live `aria-live` transcript.

## R4: Semantic `role="treegrid"` & Speech Queue Hygiene (FR-008, FR-009)
- **REQ-04.1:** WHEN trace nodes are rendered in the explorer, THE SYSTEM SHALL output valid `role="treegrid"` rows satisfying `aria-level >= 1`, `1 <= aria-posinset <= ariaSetSize`, and parent `aria-expanded` consistency.
- **REQ-04.2:** WHEN a user steps rapidly across rows, THE SYSTEM SHALL debounce `aria-live="polite"` announcements by at least 180 ms, invoke `speechSynthesis.cancel()` prior to new speech, start with speech Off (Earcons Only) with `S` toggling Speech On/Off, and honor `Mute All Audio` (`M`).

## R5: Load-Bearing Kiro MCP, Power, Crew & Blocking Gates (FR-010, FR-011, FR-012)
- **REQ-05.1:** WHEN Kiro or a client connects to `trace-sonifier` over `stdio`, THE SYSTEM SHALL return compliant `initialize` metadata, emit zero stdout bytes on `notifications/initialized`, and enforce Zod schemas (`maxSourceBytes <= 131072`, `maxSteps <= 5000`, `timeoutMs <= 2500`).
```

#### `.kiro/specs/echotrace/design.md` *(PBT Invariants)*
```markdown
# Design & Correctness Properties (PBT) — EchoTrace

## Property-Based Testing (PBT) Invariants (`fast-check` + Vitest + Kiro IDE Correctness)

1. **PBT-01 (Bounded Termination — maps to REQ-02.2):** For any generated AST/loop depth and iteration count $N \in [0, 100000]$, `runInstrumentedJs()` MUST terminate with `totalEvents <= 5000` (plus terminal `limit` event) and `haltedByLimit === true` whenever executed steps reach `5000`.
2. **PBT-02 (Monotonic Pitch-to-Depth — maps to REQ-03.1):** For all integers $1 \le a < b \le 128$, `baseFrequencyHz(b) > baseFrequencyHz(a)` holds strictly and remains below `6000 Hz`.
3. **PBT-03 (Hotspot Pulse Monotonicity — maps to REQ-03.2):** For any `loopTicks` $t_2 \ge t_1 \ge 8$, `computePulseDensity(t2).pulseCount >= computePulseDensity(t1).pulseCount` and `pulseRateHz` scales non-decreasingly without exceeding `18 Hz`.
4. **PBT-04 (Zero Dead-Code Ticks — maps to REQ-01.1, G4):** For any source containing unreachable/commented `for`/`while` blocks outside called functions, `totalLoopTicks === 0`.
5. **PBT-05 (Treegrid ARIA Consistency — maps to REQ-04.1):** For any generated `CallTreeNode[]` tree, `buildTreeGridRows()` followed by `checkAriaInvariants()` yields `valid === true`, `ariaLevel === depth >= 1`, and contiguous `ariaPosInSet` in `[1..ariaSetSize]`.
6. **PBT-06 (Speech Queue Safety — maps to REQ-04.2):** For any sequence of $K \in [1, 50]$ stepping events occurring within `2000 ms`, the debounced speech scheduler (`180 ms`) emits zero `assertive` regions and invokes `cancel()` before every spoken utterance.
```

#### `.kiro/specs/echotrace/tasks.md` *(Wave Plan)*
```markdown
# Implementation Tasks — EchoTrace

## Wave 1: `@echotrace/core` & Kiro Gate Foundation
- [ ] T1.1 Implement `packages/core` types, TS-strip + Acorn AST instrumentor, and `maxSteps=5000` limit guard (`REQ-01.1`, `REQ-02.2`, `PBT-01`, `PBT-04`).
- [ ] T1.2 Implement Call-Tree & N+1/Hot-Loop Analyzer, mono-safe Sonification Scheduler, and `checkAriaInvariants` (`REQ-03.1`, `REQ-03.2`, `REQ-04.1`, `PBT-02`, `PBT-03`, `PBT-05`).

## Wave 2: Load-Bearing Kiro Surface (`packages/mcp`, `packages/cli`, `.kiro/`, `app.json`)
- [ ] T2.1 Implement `packages/mcp` (`trace-sonifier` stdio JSON-RPC 2.0 + Zod) and register `.kiro/settings/mcp.json` (`REQ-05.1`).
- [ ] T2.2 Implement `packages/cli`, `scripts/verify-kiro.mjs`, `.kiro/hooks/trace-a11y-gate.json`, `.kiro/powers/echotrace/`, `app.json`, and `agents/*.json`.

## Wave 3: Isolated Browser Workers & Cockpit UI (`apps/web`)
- [ ] T3.1 Implement `js-tracer.worker.ts`, `pyodide-tracer.worker.ts`, and `2500ms` `Worker.terminate()` watchdog (`REQ-01.2`, `REQ-02.1`, `REQ-02.2`).
- [ ] T3.2 Implement WebAudio DSP synth, `AnalyserNode` Visual Sonar, Flame-Radar, `role="treegrid"`, and debounced `aria-live="polite"` speech queue (`REQ-03.3`, `REQ-04.1`, `REQ-04.2`, `PBT-06`).

## Wave 4: E2E Accessibility, Mono Audio Verification & Static Deploy
- [ ] T4.1 Pass `@axe-core/playwright` (`0` critical/serious) and keyboard-only E2E suite (`npm run test:e2e`).
- [ ] T4.2 Deploy `apps/web` static SPA (`$0/mo`, Cloudflare Pages / Vercel) and run `npm run verify:kiro -- --offline-fallback`.
```

> **Live Spec Authority:** The canonical specs under `.kiro/specs/echotrace/{requirements,design,tasks}.md` extend these baseline excerpts with `REQ-01.4` (3 Acoustic Bug Hunts), `REQ-03.5` (beat-synced cursor lockstep `cue.line`, `PBT-09`), `PBT-07` (bounded `.cpuprofile`/stack parsing), `PBT-08` (`diffTraces` + 3-block `bugfix.md`), and the 66-hour Dec 2–4 execution schedule (`Wave 0`–`Wave 4`).

---

## 6. Requirements & Acceptance Criteria Traceability Matrix

| ID | Summary | Implementing Module(s) | Automated Verification Gate |
|---|---|---|---|
| **FR-001** | `0ms` JS/TS Acorn/TS AST Worker (`<100ms`) | `packages/core/src/instrumentor.ts`, `apps/web/src/workers/js-tracer.worker.ts` | `core` unit + PBT tests, Playwright `AC-001` |
| **FR-002** | Background Pyodide `sys.settrace` Worker + pill | `apps/web/src/workers/pyodide-tracer.worker.ts`, `PyodideStatusPill.tsx` | Playwright `PY_READY` & live Python trace (`AC-001`, `AC-002`) |
| **FR-003** | Hard `maxSteps: 5000` & `timeoutMs: 2500` + `terminate()` | `instrumentor.ts`, `pyodide-tracer.worker.ts`, `worker-manager.ts` | `PBT-01`, Playwright infinite loop test (`AC-003`) |
| **FR-004** | Worker network & `js` DOM bridge isolation | `js-tracer.worker.ts`, `pyodide-tracer.worker.ts` | Playwright network interception `0` requests (`AC-004`) |
| **FR-005** | Shared Call-Tree & N+1 / Hot-Loop Analyzer | `packages/core/src/analyzer.ts` | `analyzer.test.ts`, `trace-sonifier` MCP (`AC-002`, `AC-010`) |
| **FR-006** | Multi-axis mono-safe WebAudio synthesis | `packages/core/src/sonifier.ts`, `apps/web/src/audio/webaudio-engine.ts` | `sonifier.pbt.test.ts`, mono video downmix audit (`AC-005`) |
| **FR-007** | Live `AnalyserNode` Sonar, Flame-Radar & Transcript | `VisualSonarCanvas.tsx`, `FlameRadar.tsx`, `LiveTranscript.tsx` | Playwright `Mute` vs active canvas pixel delta (`AC-006`) |
| **FR-008** | Semantic `role="treegrid"` + full keyboard nav | `TraceTreeGrid.tsx`, `aria-validator.ts` | `aria-validator.pbt.test.ts`, Playwright keyboard E2E (`AC-007`) |
| **FR-009** | Debounced `aria-live="polite"` (`>=180ms`) + `cancel()` | `speech-queue.ts`, `LiveTranscript.tsx` | Rapid-step 20-row Playwright test (`AC-008`) |
| **FR-010** | `trace-sonifier` stdio MCP at `.kiro/settings/mcp.json` | `packages/mcp/src/*`, `.kiro/settings/mcp.json` | `stdio-handshake.test.ts` (`AC-010`) |
| **FR-011** | Kiro Power & Crew (`app.json` + 3 agents w/ `resources`) | `.kiro/powers/echotrace/*`, `app.json`, `agents/*.json` | `kiro-schema-check.ts` (`AC-011`) |
| **FR-012** | EARS specs, steering, v1 hooks, `npm run verify:kiro` | `.kiro/{specs,steering,hooks}/*`, `scripts/verify-kiro.mjs` | `verify-kiro` asserting `exit 2` / JSON `block` (`AC-012`) |
| **FR-013** | Anomaly-first restraint & Before/After Audio Diff | `packages/core/src/diff.ts`, `DiffCompareBar.tsx`, `webaudio-engine.ts` | `diff-bugfix.pbt.test.ts`, mono A-vs-B check (`AC-017`) |
| **FR-014** | Real `.cpuprofile` / Chrome Trace & Stack-Log Importers | `packages/core/src/importers.ts`, `ProfileDropzone.tsx` | `importers.test.ts`, `>1 MB` profile E2E (`AC-018`) |
| **FR-015** | Eyes-Free Challenge Mode (`B`) + Radial Radar UI | `EyesFreeCurtain.tsx`, `VisualSonarCanvas.tsx` | Playwright `B` toggle + `@axe-core/playwright` (`AC-019`) |
| **FR-016** | 1-Click Kiro `bugfix.md` Spec Emitter (`export_bugfix_spec`) | `packages/core/src/bugfix-spec.ts`, `BugfixDrawer.tsx`, `packages/mcp` | `diff-bugfix.pbt.test.ts`, MCP schema check (`AC-020`) |
| **NFR-001** | `1` static SPA unit, `$0/mo` through Jan 29, 2027 | `apps/web/vite.config.ts`, static host deploy | Build inspection (`0` servers) + live URL smoke (`AC-014`) |
| **NFR-002** | `<100ms` JS trace, `<2.0s` FCP, `<=2500ms` halt | `js-tracer.worker.ts`, `worker-manager.ts` | Playwright timing assertions (`AC-001`, `AC-003`) |
| **NFR-003** | Mono-speaker & muted video legibility | `sonifier.ts`, `VisualSonarCanvas.tsx`, `LiveTranscript.tsx` | Day 9/10 1-ch mono export check (`AC-005`, `AC-006`) |
| **NFR-004** | Zero main-thread `eval`, zero Worker escape | `js-tracer.worker.ts`, `pyodide-tracer.worker.ts` | Static grep + Playwright network/DOM check (`AC-004`) |
| **NFR-005** | `0` critical/serious `axe-core` violations, reduced motion | `TraceTreeGrid.tsx`, `VisualSonarCanvas.tsx` | `@axe-core/playwright` E2E (`AC-007`, `AC-008`, `AC-009`) |
| **NFR-006** | Clean repo, MIT `LICENSE`, root `/.kiro/`, `<=180s` video | Repo root + `echotrace/` | Hygiene audit + zero `necrocode/` matches (`AC-013`, `AC-015`) |
| **NFR-007** | Clean-room `npm ci` + `--offline-fallback` parity | Root `"prepare"` & `"preverify:kiro"`, `scripts/verify-kiro.mjs` | Clean clone `npm ci && npm test && npm run verify:kiro -- --offline-fallback` (`AC-012`, `AC-014`) |
