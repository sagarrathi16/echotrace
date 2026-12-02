# Idea scorecard — Kiroween 2026

> [!IMPORTANT]
> **Gate E Final User Selection Override (`2026-11-25`):**  
> The user has overridden the Stage 2B `C10. SeanceUI` recommendation and finalized **`C7. EchoTrace`** (*AST Execution Profiler + Spatial WebAudio + Screen-Reader Trace Microscope* — **Frankenstein `$5,000`** + **Best Kiro Crew App `$1,000`** + **Best Demo `$1,000`** + **Overall Top-3 `$10k–$30k` engineering ceiling**) as the **FINAL Kiroween 2026 concept**.  
> The historical Stage 2B evaluation table below (`C10` at `92.0`, `C7` at `76.0` baseline) is preserved intact for audit transparency. Under Wave 1 Red-Team mitigations **`RT-01`–`RT-06`** (see [red-team-report.md](red-team-report.md)), `C7. EchoTrace`'s two prior Stage 2B bottlenecks—**`Presentation` (`3 -> 5`)** and **`Design` (`3 -> 4/5`)**—are directly resolved:
> - **`RT-01` (Dual-Runtime Profiler + Circuit Breaker):** Instant `0ms` JS/TS AST Worker gives an immediate `<20s` landing trace while Pyodide `sys.settrace` warms asynchronously with hard `maxSteps: 5000` / `timeoutMs: 2500` breakers.
> - **`RT-02` (Multi-Axis Mono-Safe Sonification + Visual Sonar):** Depth -> harmonic pitch/octave, hot-loop -> pulse density + sawtooth timbre, halt/exception -> descending discordant chime, paired with a live Visual Sonar Waveform, Flame-Radar, and `aria-live` caption transcript for mono laptop speakers & `<3:00` video.
> - **`RT-03`–`RT-06` (True ARIA `role="treegrid"`, Isolated Workers, Doubly Load-Bearing Kiro & `$0/mo` Static Uptime):** Semantic keyboard `treegrid` + debounced `aria-live` gated by `axe-core` + Playwright, shared `@echotrace/core` powering `.kiro/settings/mcp.json` (`trace-sonifier`), `.kiro/powers/echotrace/`, Kiro Crew (`app.json` + 3 agents), EARS PBT, v1 hooks (`PostFileSave`/`PreTaskExec`/`Stop` + `npm run verify:kiro`), and 1-unit static SPA uptime through Jan 29, 2027.

> **Stage:** 2B — Principal Scorecard Evaluation (`@kiro-scorecard`)  
> **Event:** Kiroween Hackathon 2026 (`https://kiroween2026.devpost.com/`)  
> **Evaluated:** `2026-11-25` | **Submission Cutoff:** `Dec 4, 2026 2:00 PM PST` (`Dec 5, 3:30 AM IST`, ~9.7 days remaining)  
> **Scope:** Independent Principal-bar evaluation of all 12 candidates (`C1`–`C12`) from `ideation/idea-longlist.md`, strictly anchored to `docs/quality-model.md` and `research/*`.

---

## Rubric source and weighting

### Official Kiroween 2026 Rubric (`[FACT]`, Governing Model)

Extracted from `research/judges-winners-and-rubric.md` §1.1 (Devpost `5 × 20%` equal weights, 50 raw points normalized to 100) and cross-checked with `research/event-and-rules.md` §6.1 (*note: Rules §6 summarizes criterion #1 as "Usefulness", while the published judging panel rubric names it "Potential Impact"*):

| Criterion | Official weight | Source | Observable product & demo proof |
|---|---:|---|---|
| **Potential Impact** *(Rules §6: Usefulness)* | **20%** | `research/judges-winners-and-rubric.md` §1.1 (`[FACT]`) | Narrow, real target user + broken current workaround + arbitrary user-supplied input (not just canned fixtures) producing Monday-morning usable output (`0:00–0:25` failure-to-fix beat). |
| **Technological Implementation** | **20%** | `research/judges-winners-and-rubric.md` §1.1 (`[FACT]`) | Root `/.kiro/` committed (NOT `.gitignore`d) with valid v1 schemas: EARS `requirements.md` driving IDE PBT, v1 `.kiro/hooks/*.json` (`trigger`, `matcher`, `action`), `.kiro/settings/mcp.json` (live JSON-RPC 2.0), `.kiro/steering/*.md`, and Kiro Crew `app.json` (`0:45–1:30` live Kiro hook/MCP execution). |
| **Design** | **20%** | `research/judges-winners-and-rubric.md` §1.1 (`[FACT]`) | Complete, coherent, WCAG-safe interactive product UI (zero fake console logs, zero static hardcoded telemetry, intentional visual craft matching track expectations; `1:30–2:15` live UI interaction). |
| **Innovation / Idea** | **20%** | `research/judges-winners-and-rubric.md` §1.1 (`[FACT]`) | Sharp, non-obvious contrarian wedge avoiding the Top-3 Clichés; novel architectural synthesis (or genuine 2-app proof for Skeleton Crew) demonstrated across 2+ real workloads (`0:25–0:45` & `2:15–2:35`). |
| **Presentation** | **20%** | `research/judges-winners-and-rubric.md` §1.1 (`[FACT]`) | Public `<= 3:00` video (target `150–165s`) opening on live software transformation inside first `20s`, end-to-end proof by `120s`, clear who/why/impact arc, public GitHub + OSI license + 1-command boot (`2:35–2:50`). |

### Principal Provisional Model (`[INFERENCE]`, Secondary Sanity-Check)

Per `docs/quality-model.md` §3, we cross-check all Gate survivors against the 100-point Principal Provisional Model (**Sponsor Indispensability 25**, **Insight Sharpness 20**, **Real Core Execution 20**, **Simplicity & Scope 15**, **Consequential Pain 10**, **Demo Velocity 10**) to detect score inflation or hidden scope/ops fragility.

---

## Top-3 Obvious Event Clichés Banned

1. **Toy Single-File Code Translator ("Draft `necrocode/`"):** Feeding an 80–200 line Python 2/COBOL/jQuery snippet into an LLM to emit FastAPI/React with self-authored tests or `else: passed += 1` dry-run fallbacks (`research/problem-and-competitors.md` §2–3). Banned unless backed by authentic non-shimmed legacy runtimes, multi-file contract extraction, and un-gamed execution.
2. **Spooky AI Chatbot / Tarot / Horror Story & Image Wrapper:** Dark-mode React UI wrapping a single-turn LLM prompt for tarot cards, ghost stories, or "haunted code roasts" without load-bearing Kiro Specs, Hooks, Steering, or MCP (`research/problem-and-competitors.md` §2).
3. **CSS-Reskin CRUD Skeleton & Inaccessible Glow-Box Costume:** Labeling two identical Todo/CRM/ledger CRUD tables as "two distinct apps" for *Skeleton Crew*, or slapping neon purple/orange gradients and >3 Hz strobe flashes onto static HTML in violation of WCAG `4.5:1` contrast and SC 2.3.1 seizure safety (`research/problem-and-competitors.md` §2).

---

## The 7 Principal Hard Gates (Pass / Fail)

Strict compliance checks for **Kiroween 2026** (`team_size_current: 1`, `~9.7 days` left, brand-new repo in window `Oct 30 – Dec 4, 2026`, public GitHub + OSI license + root `/.kiro/` valid v1 schemas, `<= 3:00` video, **free public URL alive through Jan 29, 2027**). Any single `FAIL` automatically marks the candidate **`DISQUALIFIED`**.

| Candidate | G1 Rules & Jan 29 Free URL | G2 Sponsor Load-Bearing | G3 Anti-Cliché & Plain-English | G4 Real-Brain (No Stubs) | G5 Stack <=2 Units | G6 Multi-Actor / HITL | G7 20s Hook & Safety | Result |
|---|---|---|---|---|---|---|---|---|
| **C1. NecroCode v2** | **PASS** *(Tight: free Docker PaaS sleeps; fresh repo/purge needed)* | **PASS** *(EARS PBT + `PostFileSave` parity gate + fixed MCP)* | **PASS** *(Borderline: clears Cliché #1 via real `cobc` + `py2.7`, still crowded)* | **PASS** *(Real `cobc` + `python2.7` subprocesses; zero `passed += 1`)* | **PASS** *(Tight: 1 container bundling 3 runtimes + SPA)* | **PASS** *(Legacy vs FastAPI + Fuzzer + Human Sign-Off)* | **PASS** *(Risk: 30–50s container cold-start hurts 20s live judge hook)* | **PASS** *(High Ops Risk)* |
| **C2. DeadWire** | **PASS** *(100% static SPA, $0 uptime)* | **PASS** *(Round-trip PBT + Powers + hex MCP)* | **PASS** *(Real CP437/FidoNet dissector, not chat)* | **PASS** *(Real deterministic byte parser in WASM/TS)* | **PASS** *(1 static runtime unit)* | **PASS** *(Protocol Engine + Parser + Bit-Flip Fuzzer)* | **PASS** *(Instant CRT boot -> hover hex highlight)* | **PASS** |
| **C3. RunbookCrypt** | **PASS** *(Container needed)* | **PASS** *(`PreToolUse` safety block + MCP)* | **PASS** *(Anti-chatbot live runbook execution)* | **PASS** *(Unless locked to mock endpoints -> then fails)* | **PASS** *(1–2 units)* | **PASS** *(Runner + Safety Gate + Target + Human)* | **FAIL** *(Public unauthenticated shell/runbook executor through Jan 29 = RCE/SSRF hazard; mocking voids G4)* | **DISQUALIFIED** (`FAIL G7`) |
| **C4. RuleSpine** | **PASS** *(100% static SPA, $0 uptime)* | **PASS** *(`PreTaskExec`/`PostFileSave` import-boundary hook `exit 2` + PBT)* | **PASS** *(2 truly distinct apps: Ops Drill + Hex Dungeon)* | **PASS** *(Real event-sourced reducer + deterministic replay)* | **PASS** *(1 static runtime unit)* | **PASS** *(Core Spine + App1/App2 actors + Time-Travel Verifier)* | **PASS** *(Split-screen dual replay in 20s)* | **PASS** |
| **C5. GateFrame** | **PASS** *(100% static SPA, $0 uptime)* | **PASS** *(Powers + EARS PBT + hooks)* | **PASS** *(Orthogonal A11y + HMAC Webhook engines)* | **PASS** *(Real luminance math + WebCrypto HMAC)* | **PASS** *(1 static runtime unit)* | **PASS** *(Rule Engine + Target Worker + Chaos Injector)* | **PASS** *(4.2 Hz flash block + shuffled HMAC race)* | **PASS** |
| **C6. PennyCrypt** | **PASS** *(100% static SPA + SQLite-WASM)* | **PASS** *(Ledger conservation PBT + float-blocking hook)* | **FAIL** *(Tax-receipt vault + bill-split settler = two money/CRUD ledger skins on 1 ledger DB -> violates Skeleton Crew Cliché #3)* | **PASS** *(Real integer min-cash-flow solver)* | **PASS** *(1 static runtime unit)* | **PASS** *(Payer/Payee + Solver + Verifier)* | **PASS** *(Low thematic fit, safe)* | **DISQUALIFIED** (`FAIL G3`) |
| **C7. EchoTrace** | **PASS** *(100% static SPA + Pyodide)* | **PASS** *(EARS latency/audio PBT + axe hook + MCP)* | **PASS** *(AST + WebAudio + ARIA chimera)* | **PASS** *(Real Pyodide `sys.settrace` + WebAudio)* | **PASS** *(1 static runtime unit)* | **PASS** *(Tracer + Graph Builder + Audio/ARIA + Dev)* | **PASS** *(Tight: Pyodide boot latency must stay <10s)* | **PASS** |
| **C8. WireStitch** | **PASS** *(100% static SPA + WASM)* | **PASS** *(Multi-Power per protocol + contract-replay hook)* | **PASS** *(3-domain capture/WASM/graph bridge)* | **PASS** *(Real RFC5424/binary frame dissector)* | **PASS** *(1 static runtime unit)* | **PASS** *(Ingestor + Dissector + Contract Router)* | **PASS** *(Safe, bundled `.pcap`/syslog captures)* | **PASS** |
| **C9. Paper2Schema** | **FAIL** *(Cloud vision keys risk exhaustion/abuse before Jan 29; free OCR unreliable)* | **PASS** *(3NF PBT + SQLite DDL hook)* | **PASS** *(OCR + 3NF solver + SQLite-WASM)* | **FAIL** *(Client-side `Tesseract.js` fails on messy handwritten whiteboards/forms; fails live execution bar)* | **PASS** *(1–2 units)* | **PASS** *(Extractor + 3NF Solver + SQLite + Human)* | **FAIL** *(Live OCR failure breaks <120s demo proof)* | **DISQUALIFIED** (`FAIL G1/G4`) |
| **C10. SeanceUI** | **PASS** *(100% static SPA, $0 uptime through Jan 29)* | **PASS** *(Luminance/Hz EARS PBT + `exit 2` blocking hooks + `wcag-telemetry` MCP + Crew)* | **PASS** *(Inverts Costume Contest strobe/contrast cliché into a real a11y compiler)* | **PASS** *(Real WCAG luminance + `rAF` frame-flash Hz sampler + CSS/Tailwind compiler)* | **PASS** *(1 static runtime unit)* | **PASS** *(Theme/Token Crafter + Flash/Contrast Engine + Blocking Gate + Human)* | **PASS** *(Instant safe slider-to-`3.4 Hz BLOCKED`->Calm Mode snap; safe by design)* | **PASS** |
| **C11. CryptGraph** | **PASS** *(If pure client-side TS/WASM SPA; FAIL risk if hosted backend sleeps)* | **PASS** *(AST EARS PBT + prune gates + `crypt-ast` MCP + Crew)* | **PASS** *(Tactile graveyard metaphor, though adjacent to generic code visualizers)* | **PASS** *(Real TS compiler AST in worker; note: browser verifies AST/types, local Kiro runs unit tests)* | **PASS** *(1 static runtime unit if TS-first WASM)* | **PASS** *(Call-Graph Scanner + Entrypoint Resolver + Prune Verifier + Human)* | **PASS** *(5s repo-to-tombstone map; bundled OSS snapshots prevent GitHub 403)* | **PASS** |
| **C12. PhantomDiff** | **PASS** *(100% static SPA, $0 uptime through Jan 29)* | **PASS** *(Native Kiro `bugfix.md` Bugfix Spec emitter + DOM/Playwright hook + `dom-xray` MCP + Crew)* | **PASS** *(Operationalizes *Kiroween Invitation* insight; structural DOM/Tab-loop X-ray vs pixel diff)* | **PASS** *(Real computed `getBoundingClientRect`, contrast & `tabIndex` graph in sandboxed `srcdoc` iframes)* | **PASS** *(1 static runtime unit)* | **PASS** *(Baseline DOM + Mutated DOM + Geometry/Focus Differ + Human)* | **PASS** *(Draggable X-ray lens -> `bugfix.md` in <20s; zero CORS error on editor/snapshots)* | **PASS** |

---

## Calibrated Weighted Scoring (1–5 Anchors)

All scores use strict integer `1–5` anchors (`docs/quality-model.md` §4: `3` = Competent, `4` = Strong, `5` = Rare Benchmark with concrete proof).  
**Official Kiroween 2026 Formula:** `Weighted Total = ((Impact + Tech + Design + Innovation + Presentation) / 5) × 20 - Penalties`.

### Primary Official Rubric Table (`5 × 20%`, Governing)

| Candidate | Track (+ Stackable Bonuses) | Impact (20%) | Tech / Kiro (20%) | Design (20%) | Innovation (20%) | Presentation (20%) | Penalties | Official Total | Provisional Cross-Check (`INFERENCE`) | Confidence | Rank |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|
| **C10. SeanceUI** | **Costume Contest** (+Crew, +Demo) | 4 | 5 | 5 | 4 | 5 | 0 | **92.0** | **94.0** | **High** | **1** |
| **C12. PhantomDiff** | **Costume Contest** (+Crew, +Demo) | 4 | 5 | 4 | 4 | 4 | 0 | **84.0** | **88.0** | **High** | **2** |
| **C4. RuleSpine** | **Skeleton Crew** (+Crew, +Demo) | 4 | 5 | 3 | 4 | 4 | 0 | **80.0** | **84.0** | **Medium** | **3** *(tie)* |
| **C11. CryptGraph** | **Costume** or **Resurrection** (+Crew, +Demo) | 4 | 4 | 5 | 3 | 4 | 0 | **80.0** | **76.0** | **Medium** | **3** *(tie)* |
| **C2. DeadWire** | **Resurrection** (+Crew, +Demo) | 3 | 4 | 5 | 4 | 4 | 0 | **80.0** | **78.0** | **Medium** | **3** *(tie)* |
| **C7. EchoTrace** | **Frankenstein** (+Crew, +Demo) | 4 | 4 | 3 | 5 | 3 | 0 | **76.0** | **79.0** | **Low-Med** | **6** |
| **C8. WireStitch** | **Frankenstein** (+Crew) | 4 | 4 | 3 | 3 | 3 | 0 | **68.0** | **74.0** | **Medium** | **7** |
| **C5. GateFrame** | **Skeleton Crew** (+Crew) | 3 | 4 | 3 | 3 | 3 | 0 | **64.0** | **69.0** | **Medium** | **8** *(tie)* |
| **C1. NecroCode v2** | **Resurrection** (+Crew) | 4 | 4 | 3 | 2 | 3 | 0 *(note: -1 Provisional Simplicity)* | **64.0** | **64.0** | **Low** | **8** *(tie)* |
| **C3. RunbookCrypt** | *Disqualified (`G7`)* | — | — | — | — | — | — | **NO-GO** | **NO-GO** | — | **DQ** |
| **C6. PennyCrypt** | *Disqualified (`G3`)* | — | — | — | — | — | — | **NO-GO** | **NO-GO** | — | **DQ** |
| **C9. Paper2Schema** | *Disqualified (`G1/G4`)* | — | — | — | — | — | — | **NO-GO** | **NO-GO** | — | **DQ** |

### Principal Provisional Model Breakdown (`INFERENCE` Secondary Sanity-Check)

| Candidate | Sponsor (25) | Insight (20) | Real Exec (20) | Simplicity (15) | Pain (10) | Demo (10) | Penalties | Provisional Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **C10. SeanceUI** | 5 (`25`) | 4 (`16`) | 5 (`20`) | 5 (`15`) | 4 (`8`) | 5 (`10`) | 0 | **94.0** |
| **C12. PhantomDiff** | 5 (`25`) | 4 (`16`) | 4 (`16`) | 5 (`15`) | 4 (`8`) | 4 (`8`) | 0 | **88.0** |
| **C4. RuleSpine** | 5 (`25`) | 4 (`16`) | 5 (`20`) | 3 (`9`) | 3 (`6`) | 4 (`8`) | 0 | **84.0** |
| **C7. EchoTrace** | 4 (`20`) | 5 (`20`) | 4 (`16`) | 3 (`9`) | 4 (`8`) | 3 (`6`) | 0 | **79.0** |
| **C2. DeadWire** | 4 (`20`) | 4 (`16`) | 4 (`16`) | 4 (`12`) | 3 (`6`) | 4 (`8`) | 0 | **78.0** |
| **C11. CryptGraph** | 4 (`20`) | 3 (`12`) | 4 (`16`) | 4 (`12`) | 4 (`8`) | 4 (`8`) | 0 | **76.0** |
| **C8. WireStitch** | 4 (`20`) | 3 (`12`) | 4 (`16`) | 4 (`12`) | 4 (`8`) | 3 (`6`) | 0 | **74.0** |
| **C5. GateFrame** | 4 (`20`) | 3 (`12`) | 4 (`16`) | 3 (`9`) | 3 (`6`) | 3 (`6`) | 0 | **69.0** |
| **C1. NecroCode v2** | 4 (`20`) | 2 (`8`) | 4 (`16`) | 3 (`9`) | 4 (`8`) | 3 (`6`) | `-3` (`-1` Infra-Bloat) | **64.0** |

---

## Candidate-by-candidate rationale

### 1. C10. SeanceUI — **Primary Winner (`92.0` Official / `94.0` Provisional)**
- **Why It Wins:** Kiroween 2026 elevated **Design (`20%`)** and **Presentation (`20%`)** to equal status with tech/impact (`research/judges-winners-and-rubric.md` §1.1), placed Kiro UX Lead **Floor Mesters** on the judging panel, and offers a stackable **$1,000 Best Demo Bonus** (highest Presentation score in top 10% overall). `C10` directly turns *Costume Contest*'s #1 failure mode (seizure-inducing >3 Hz flashing neon dark mode) into an exact mathematical compiler: real WCAG 2.2 luminance/APCA contrast checks + real `requestAnimationFrame` luminance-delta flash-Hz telemetry + instant `@media (prefers-reduced-motion: reduce)` Calm-Mode parity + CSS/Tailwind/React token export.
- **Kiro Load-Bearing Proof:** EARS invariants (`>= 4.5:1` contrast, `<= 3.0 Hz` flash rate, 100% reduced-motion fallback) extract cleanly into IDE PBT; `.kiro/hooks/a11y-gate.json` (`v1`) blocks broken exports with `exit 2`; `.kiro/settings/mcp.json` (`wcag-telemetry`) audits arbitrary pasted CSS/HTML; and Kiro Crew `app.json` (`contrast-auditor`, `motion-warden`, `svg-crafter`) captures **Best Kiro Crew App ($1k)**.
- **Jan 29 Uptime & Solo Feasibility:** 100% client-side static Vite/React/TS SPA (`$0/mo`, zero cold starts, zero external API keys). Easily executable by 1 builder in ~9.7 days with maximum visual craft.
- **Required Guardrail (`Potential Impact 20%`):** Must support **pasting arbitrary CSS/HTML/Tailwind tokens** plus non-Halloween dark-mode presets (e.g., IDE theme, Financial Dark Dashboard) alongside the Haunted Seance Showcase so enterprise/TAM judges (`Geethanjali`, `Asad`) see Monday-morning utility beyond October.

### 2. C12. PhantomDiff — **Backup (`84.0` Official / `88.0` Provisional)**
- **Why It Is #2:** Directly operationalizes 2025 Costume Contest winner *Kiroween Invitation*'s core insight (*"Green tests were not enough"*). Sweeping an interactive "Ectoplasm X-Ray" ghost lens over two live sandboxed DOM states inspects actual `getBoundingClientRect()` deltas (CLS shifts, clipped overflow), computed contrast drops, and tangled `tabIndex` keyboard loops—then emits a valid Kiro **Bugfix Spec (`bugfix.md`)** (`Current Behavior` / `Expected Behavior` / `SHALL CONTINUE TO`), paired with a Playwright/DOM `PostFileSave` hook and `dom-xray` MCP.
- **Why Below C10:** Browser same-origin policy prevents inspecting arbitrary third-party `https://` URLs in a static SPA (live external URLs require the local Playwright MCP, while the hosted public URL works on editable HTML/CSS/component pairs and bundled multi-state UI fixtures). Also slightly less immediate emotional spectacle than C10's live oscilloscope + SVG phantom control deck (`Design 4` vs `5`).

### 3. C11. CryptGraph — **Tied #3 (`80.0` Official / `76.0` Provisional)**
- **Deep Architectural Verdict (Client-Side AST vs. Backend through Jan 29, 2027):**
  - **Pure Client-Side Browser AST (`typescript` compiler API + `web-tree-sitter` WASM in a Web Worker) is strictly superior to a backend** for Kiroween's Jan 29, 2027 free-URL rule. A FastAPI backend on free PaaS risks 30–50s cold-start sleeps (breaking the 20s judge hook), unauthenticated GitHub `git clone` 403 rate limits (`60 req/hr`), and server resource abuse. A static Vite SPA with bundled real OSS snapshots + `.zip`/folder (`webkitdirectory`) upload runs at `$0/mo` with 99.99% uptime.
  - **Critical Execution Caveat (`G4`):** Without WebContainers, a pure browser SPA **cannot execute `pytest`/`vitest` unit tests** after pruning a tombstone; the browser can only run real TypeScript/AST re-parsing and `ts.getPreEmitDiagnostics()` dangling-import checks, leaving full test-suite execution to the local Kiro `PostFileSave` hook & `crypt-ast` MCP. Furthermore, maintaining *both* TS compiler API and `web-tree-sitter` Python WASM + an isometric SVG graveyard in 9.7 days solo creates scope strain (TS-first would be mandatory).
- **Deep Market-Collision Verdict (vs. `C10`, `C12`, `C4`):**
  - **`C11` carries the highest "generic devtool collision" risk of the Top 4.** Judges (`Jason Andersen`, `Massimo Re Ferre`) regularly see hackathon "GitHub repo visualizer / D3 dependency graph / dead-code finder" projects—and production OSS tools (`knip`, `ts-prune`, `vulture`) already solve static dead-code detection better than a 9-day hackathon parser. Moreover, static call-graph false positives on framework decorators (`@app.get`), dynamic imports, and barrel re-exports (`index.ts`) risk breaking judge trust during live uploads. `C10` (luminance/flash compiler) and `C12` (layout/focus X-ray -> `bugfix.md`) hit sharper, less-crowded wedges with deterministic, low-false-positive math.

### 4. C4. RuleSpine — **Tied #3 (`80.0` Official / `84.0` Provisional)**
- **Why #3:** Best-in-class **Skeleton Crew** architecture echoing *InteractionKit* ($30k) and *Impulse Kit*: one `<500 LOC` event-sourced deterministic core powering two genuinely distinct offline-first apps (Ops Incident Drill Console + Tactical Hex-Dungeon Engine), strictly isolated by a Kiro `PreTaskExec`/`PostFileSave` import-boundary hook returning `exit 2` on cross-app leakage.
- **Why Below C10 & C12:** Solo-building **two** completely separate interactive UIs in ~9.7 days creates severe surface-area risk on **Design (`20%`)** (`3/5` realistic calibration), whereas `C10` and `C12` focus 100% of polish on one cohesive interface.

### 5. C2. DeadWire — **Tied #3 (`80.0` Official / `78.0` Provisional)**
- **Why #3:** Strongest non-code-translator **Resurrection** concept (authentic CP437/ANSI BBS + FidoNet `.pkt`/XMODEM dissector generating byte-verified TS/Python parsers inside an amber-phosphor CRT museum UI; 100% static WASM SPA). Held back from #1/#2 by narrower **Potential Impact (`3/5`)**: hard to convince general enterprise/AWS judges that retro BBS/FidoNet parsers solve an urgent Monday-morning pain compared to *Faxi*'s offline seniors or `C10`/`C12`'s universal frontend UI bugs.

### 6. C7. EchoTrace (`76.0` Official / `79.0` Provisional)
- Highest pure **Innovation (`5/5`)** in the **Frankenstein** category (Pyodide trace hooks + spatial 3D WebAudio earcons + WCAG ARIA treegrid for blind/eyes-free developers). Penalized in `Design (3)` and `Presentation (3)` by Pyodide ~10MB cold-load latency and the reality that spatial stereo audio is hard to convey cleanly in a `<3:00` video watched on laptop speakers.

### 7. C8. WireStitch (`68.0` Official / `74.0` Provisional)
- Clean Kiro Powers showcase (one Power per protocol) and real binary/RFC5424 syslog/webhook time-travel, but visually resembles Wireshark + node graphs and lacks an instant <20s emotional/visual hook (`Design 3`, `Innovation 3`, `Presentation 3`).

### 8. C5. GateFrame (`64.0` Official / `69.0` Provisional)
- Valid Skeleton Crew separation (A11y Flash Gatekeeper + HMAC Webhook Retry-Storm Simulator), but the two apps feel artificially paired around a generic assertion runner, diluting product coherence (`Design 3`, `Innovation 3`, `Presentation 3`).

### 9. C1. NecroCode v2 (`64.0` Official / `64.0` Provisional)
- Even with real `cobc` + `python2.7` subprocesses and fixed MCP/hooks, `C1` sits right next to Cliché #1 (`Innovation 2`), packs 3 runtimes into one free-tier Docker container (`-1` Provisional Infra-Bloat Penalty + Jan 29 cold-start risk), and offers low `Design (3)` excitement relative to Costume/Skeleton/Resurrection alternatives.

### 10. Disqualified Candidates (`C3`, `C6`, `C9`)
- **C3. RunbookCrypt (`NO-GO`):** Fails **`G7` (Safety/RCE)** if executing live shell/endpoint commands on a public URL through Jan 29, 2027, or fails **`G4`** if restricted to synthetic mocks.
- **C6. PennyCrypt (`NO-GO`):** Fails **`G3` (Skeleton Crew Anti-Cliché)**—tax-receipt vault and bill-split settler are two financial ledger CRUD tables sharing a cents DB, failing the "two genuinely distinct applications" mandate.
- **C9. Paper2Schema (`NO-GO`):** Fails **`G1/G4`**—client-side `Tesseract.js` fails reliably on messy handwritten whiteboards (`G4`/`G7`), while cloud vision API keys risk quota exhaustion/billing breakage before Jan 29, 2027 (`G1`).

---

## Strategic Category & Stackable Bonus Fit (`KW-03` / `research/event-and-rules.md` §3)

> **Eligibility Note (`[ASSUMPTION]`):** Solo builder (`team_size_current: 1`) is assumed ineligible for **Best Student Project** and **Best Ghost of Kiroween Past**; verify founder LinkedIn/startup website before targeting **Best Startup Project ($10k)**.

| Top Candidate | Primary Category ($5k) | Overall Top-3 Shot ($10k–$30k) | Best Kiro Crew App ($1k) | Best Demo Bonus ($1k) | Blog (2k cr) + Social Blitz (Pro+) | Strategic Verdict |
|---|---|---|---|---|---|---|
| **C10. SeanceUI** | **Costume Contest** | **Strong** (`Design`+`Pres` = 40% lock) | **High** (`app.json` + 3 a11y agents + MCP) | **Very High** (Live Hz gauge + calm snap) | **Yes** (Low cost) | **Optimal Risk-Adjusted Stack** |
| **C12. PhantomDiff** | **Costume Contest** | **Solid** (High Impact + `bugfix.md`) | **High** (`app.json` + 3 DOM agents + MCP) | **High** (X-ray lens sweep) | **Yes** (Low cost) | **Best Pure-Utility Backup** |
| **C4. RuleSpine** | **Skeleton Crew** | **Moderate** (Solo 2-UI polish risk) | **High** | **Moderate** | **Yes** | **Best if 2+ builders** |
| **C11. CryptGraph** | **Costume** or **Resurrection** | **Moderate** (Visualizer crowd risk) | **High** | **High** (Graveyard visual) | **Yes** | **High visual, medium crowd risk** |

---

## Sensitivity analysis (+/-25% weight shift)

Per `docs/quality-model.md` §5, we vary the two highest-variance Kiroween 2026 criteria—**Potential Impact (`20%`)** and **Design (`20%`)**—by `±25%` (`15%` to `25%`), plus a joint `+25%` **Impact + Tech** shift (renormalizing the remaining three to `16.67%` each), and an adversarial skeptic stress-test against `C10`:

| Scenario | Weights (`Imp / Tech / Des / Inn / Pres`) | C10 SeanceUI | C12 PhantomDiff | C4 RuleSpine | C11 CryptGraph | C2 DeadWire | Leader Flips? |
|---|---|---:|---:|---:|---:|---:|---|
| **Baseline (Official)** | `20 / 20 / 20 / 20 / 20` | **92.0** (#1) | **84.0** (#2) | 80.0 (#3t) | 80.0 (#3t) | 80.0 (#3t) | **No** |
| **+25% Impact / -25% Design** | `25 / 20 / 15 / 20 / 20` | **91.0** (#1) | **84.0** (#2) | 81.0 (#3) | 79.0 (#4t) | 79.0 (#4t) | **No** |
| **-25% Impact / +25% Design** | `15 / 20 / 25 / 20 / 20` | **93.0** (#1) | **84.0** (#2) | 79.0 (#5) | 81.0 (#3t) | 81.0 (#3t) | **No** |
| **+25% Impact & +25% Tech** *(renorm.)* | `25 / 25 / 16.7 / 16.7 / 16.7` | **91.7** (#1) | **85.0** (#2) | 81.7 (#3) | 80.0 (#4t) | 78.3 (#5) | **No** |
| **Adversarial Skepticism** *(C10 Impact=3, Inn=3)* | `20 / 20 / 20 / 20 / 20` | **84.0** (#1t) | **84.0** (#1t) | 80.0 (#3) | 80.0 (#3) | 80.0 (#3) | **Tie only** if C10 drops on 2 pillars |

**Sensitivity Verdict:** **`STABLE`** (`High` confidence on Primary `C10` and Backup `C12`). `C10 SeanceUI` leads every `±25%` weight permutation by `6.7–9.0` points, and `C12 PhantomDiff` holds `#2` cleanly across every shift.

---

## Primary recommendation, backup & 4-Hour Falsifier

### Primary Recommendation: **C10. SeanceUI** *(Costume Contest + Best Kiro Crew App + Best Demo Bonus)*
- **Plain-English One-Liner (0 buzzwords):** A live dark-mode and Halloween UI workbench that measures text contrast and flash speed in real time, blocks unsafe animations with Kiro hooks, and generates a one-click calm version.
- **Top 3 Clichés Rejected:** Rejects toy single-file code translators, spooky AI tarot/chatbots, and inaccessible neon/strobing CSS skins (turning the #3 cliché into the core safety compiler).
- **Narrow User & Concrete Pain:** Frontend/UI developers building dark-mode apps, games, or seasonal promos who accidentally ship `<4.5:1` contrast, `>3 Hz` seizure-risk flashes (WCAG SC 2.3.1), or missing `prefers-reduced-motion` fallbacks (`research/problem-and-competitors.md` §4).
- **Sponsor Load-Bearing Primitives:** EARS specs (`>=4.5:1`, `<=3.0 Hz`, 100% calm parity) -> IDE PBT; v1 `PostFileSave` + `PreTaskExec`/`Stop` (`exit 2`) command hooks rejecting failing CSS/SVG exports; `.kiro/settings/mcp.json` (`wcag-telemetry`); `fileMatch` steering; and Kiro Crew `app.json` (`contrast-auditor`, `motion-warden`, `svg-crafter`).
- **Multi-Actor & 100% Live Core:** Token/SVG Crafter <-> Real Luminance & `requestAnimationFrame` Flash-Hz Sampler <-> Kiro Blocking Hook & CSS/Tailwind/React Compiler <-> Human Sign-Off. `--offline-fallback`: 100% browser-native deterministic computation + local CLI MCP (`0` external keys).
- **Stack Budget:** `1` runtime unit (Static React/TS + SVG/Canvas SPA hosted free through Jan 29, 2027 + local Kiro MCP/Crew).
- **First-20s Demo Hook:** Atmospheric haunted control deck -> drag "Lightning Intensity" past safe bounds -> live analog needle hits `3.4 Hz` (`SC 2.3.1 BLOCKED`), Kiro hook exits `2` blocking export, click **Auto-Exorcise & Calm Parity** -> snaps into certified green WCAG compliance while keeping dark-mode craft intact (plus instant paste-your-own-CSS audit).

### Backup Recommendation: **C12. PhantomDiff** *(Costume Contest + Best Kiro Crew App + Best Demo Bonus)*
- **Plain-English One-Liner (0 buzzwords):** Overlays translucent ghost snapshots of your web page's layout, text contrast, and keyboard tab order across code edits and writes a Kiro bugfix spec whenever a change breaks the UI.
- **Why It Backs Up C10 Cleanly:** Same `1`-unit static SPA footprint (100% free uptime through Jan 29, 2027), same `Costume Contest + Crew + Demo` prize path, and leverages Kiro's native **`bugfix.md` Bugfix Spec** + Playwright/DOM hooks if C10's general-utility perception falters.

### 4-Hour Falsifier (Mandatory Gate Before Locking Full Build)
Within the first **4 hours** of Day 1, build the minimal `SeanceUI` spike (1 bespoke SVG haunted card + real WCAG contrast + real `rAF` luminance-delta flash-Hz detector + arbitrary CSS token input + 1 live Kiro `v1` `PostFileSave`/`PreTaskExec` `exit 2` hook + `wcag-telemetry` stdio MCP handshake) and test these two falsification signals:
1. **Everyday Impact Falsifier:** Ask 2 neutral developers (or evaluate cold without Halloween context) whether pasting real Tailwind/CSS dark-mode tokens into `SeanceUI` produces an immediately actionable, non-trivial fix—if it still feels like a "Halloween-only toy" (`Impact <= 3`), **pivot immediately to Backup `C12 PhantomDiff`** (or fold C10's contrast/flash telemetry directly into C12's X-ray lens).
2. **Kiro Hook & Telemetry Falsifier:** Confirm in Kiro IDE/CLI that an agent CSS edit exceeding `3.0 Hz` or `<4.5:1` contrast reliably fires the v1 `PostFileSave` / `PreTaskExec` hook (`exit 2`) and that the `rAF` luminance-flash sampler matches known `2 Hz` vs `4 Hz` synthetic CSS animations within `±0.2 Hz` in headless/real browser. If `rAF` frame sampling drifts wildly across throttled browser tabs, switch the primary flash analyzer to deterministic CSS/SVG `@keyframes` timing-curve + luminance-delta AST calculation (`--offline-fallback` verified) or pivot to `C12`.

---

> [!IMPORTANT]
> **Gate E Final User Selection Override (`2026-11-25`) — Active Execution Lock: `C7. EchoTrace`**  
> By explicit user selection at Gate E, **`C7. EchoTrace`** supersedes `C10. SeanceUI` as the locked Kiroween 2026 build target (**Frankenstein `$5,000`** + **Best Kiro Crew App `$1,000`** + **Best Demo `$1,000`** + **Overall Top-3 `$10,000–$30,000`** engineering ceiling), with the historical Stage 2B scoring tables above retained unchanged for auditability.  
> **Post-Mitigation Rubric Impact (`RT-01`–`RT-06` in [red-team-report.md](red-team-report.md)):**
> - **`Presentation` (`3 -> 5`):** `RT-01` (`0ms` JS AST Worker instant landing trace + `maxSteps: 5000` / `timeoutMs: 2500` circuit breaker) + `RT-02` (harmonic pitch-per-depth + pulse-density/sawtooth hot-loop + discordant halt chime + synchronized Visual Sonar Waveform, Flame-Radar & `aria-live` caption transcript) eliminate Pyodide spinner lag and mono-speaker/YouTube audio ambiguity in the `<3:00` video.
> - **`Design` (`3 -> 4/5`):** `RT-02` (Visual Sonar + Call-Stack Flame-Radar) + `RT-03` (true WAI-ARIA `role="treegrid"` with `Alt+Arrow*` / `Home/End` keyboard nav + debounced `aria-live="polite"` verified by `axe-core` & Playwright) elevate `EchoTrace` from an audio-only prototype to a polished, dual-sensory developer microscope.
> - **`Tech / Kiro` (`4 -> 5`) & Ops (`G1–G7` PASS):** `RT-04` (isolated JS + Pyodide Web Workers, zero fake traces) + `RT-05` (shared `@echotrace/core` across SPA, `trace-sonifier` MCP, `.kiro/powers/echotrace/`, Kiro Crew `app.json` + 3 agents, EARS PBT, and v1 `PostFileSave`/`PreTaskExec`/`Stop` hooks + `npm run verify:kiro`) + `RT-06` (`1`-unit `$0/mo` static Vite/React/TS/Workers SPA through Jan 29, 2027) raise `C7. EchoTrace`'s post-mitigation ceiling to **`88.0–92.0` Official** (`4-Hour Day-1 Falsifier` mandatory per [red-team-report.md](red-team-report.md) §6).
