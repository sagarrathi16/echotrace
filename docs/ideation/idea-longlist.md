# Kiroween 2026 — Idea Longlist & Anti-Cliché Shortlist

- **Stage:** 2A — Principal Idea Generation (`@kiro-idea-gen`)
- **Event:** Kiroween Hackathon 2026 (`https://kiroween2026.devpost.com/`)
- **Generated:** `2026-11-25` | **Submission Cutoff:** `Dec 4, 2026 2:00 PM PST` (`Dec 5, 3:30 AM IST`, ~9.7 days)
- **Binding Rubric (`KW-04`):** `5 × 20%` equal weights — **Potential Impact (20%)**, **Technological Implementation (20%)**, **Design (20%)**, **Innovation / Idea (20%)**, **Presentation (20%)** (`Design + Presentation = 40%`).
- **Mandatory Constraints (`KW-01`, `KW-02`, `KW-03`, `KW-06`, `KW-07`):**
  - Solo builder (`team_size_current: 1`; skills: Python, TypeScript, React, FastAPI, Kiro IDE, Docker).
  - Brand-new project in window (`Oct 30 – Dec 4, 2026`), public GitHub repo, OSI license, **`/.kiro/` committed at repo root** (NOT `.gitignore`d), `< 3:00` video, and **live working public URL free through Jan 29, 2027**.
  - Valid Kiro v1 schemas only: `.kiro/hooks/*.json` (`"version": "v1"`, `"hooks": [{trigger, matcher, action}]`), `.kiro/settings/mcp.json` (never repo root), EARS `requirements.md` (`WHEN ... THE SYSTEM SHALL ...`) for IDE PBT, `.kiro/steering/*.md`, and Kiro Crew `app.json` + `agents/*.json` for the stackable **Best Kiro Crew App ($1,000)** + **Best Demo ($1,000)** bonuses.
  - Existing `workspace/hackathons/kiroween/necrocode/` scaffold **FAILED `G3`/`G4` (`NO-GO`)** (`KW-07`).

---

## Step 0: Explicit Top-3 Event Clichés Ban List (`KW-08`)

Every candidate below explicitly rejects the **Top 3 Obvious Ideas** ~80% of Kiroween entrants will submit:

| # | Banned Cliché Archetype | Why 80% Build It & Why It Loses in 2026 | Hard Stage-2 Ban Rule |
|---|---|---|---|
| **1** | **Toy Single-File Code Translator ("Draft NecroCode")** | Feeding an 80–200 line Python 2/COBOL/jQuery snippet into an LLM to emit FastAPI/React, backed by self-written unit tests or `passed += 1` dry-run fallbacks (`KW-07`). Fails `G3` + `G4` + `Impact (20%)` and collapses against *Faxi* (real physical fax bridge) and *InteractionKit* (real CV + 2 apps). | **BANNED** unless rebuilt around real legacy runtimes (`gnucobol` / unshimmed `python:2.7`), multi-file AST/contract extraction, and un-gamed cross-runtime execution (see **C1**). |
| **2** | **Spooky AI Chatbot / Tarot / Horror Story & Image Wrapper** | Dark-mode chat UI wrapping an LLM to generate tarot cards, ghost stories, or "haunted code roasts" without new systems architecture. Zero genuine need for Kiro Specs/Hooks/MCP; fails `G2`, `G3`, and `Tech Implementation (20%)`. | **BANNED** outright—zero single-turn horror chatbots, tarot generators, or LLM roast wrappers. |
| **3** | **CSS-Reskin CRUD Skeleton & Inaccessible Glow-Box Costume** | Labeling the same Todo/CRM table with two color themes for *Skeleton Crew*, or slapping neon purple/orange gradients and >3 Hz strobe flashes onto static HTML for *Costume Contest* (violating WCAG `4.5:1` contrast and SC 2.3.1 seizure safety). | **BANNED**—*Skeleton Crew* candidates must ship **2 genuinely distinct problem domains** on 1 lean core; *Costume Contest* candidates must enforce verifiable WCAG 2.2 + reduced-motion craft. |

---

## Step 1: 12 Divergent Candidates Across All 4 Kiroween Categories

### Category A: Resurrection (`KW-03` — $5,000 Category + Stackable Bonuses)

#### C1. NecroCode v2 — Cross-Runtime Ledger & COBOL/Python 2.7 Shadow Verifier *(Radical `necrocode/` Rebuild)*
- **Plain-English One-Liner:** Runs real COBOL and unshimmed Python 2.7 financial scripts inside isolated runtimes alongside a new Python 3 API and blocks code edits whenever a single cent drifts.
- **Target Track & Bonus Stack:** **Resurrection** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan through Jan 29, 2027: single container on Render/Fly/HF Spaces running FastAPI + `gnucobol` + `python2.7` + built SPA, with pre-warmed health check; high ops risk if free-tier sleeps.)*
- **Narrow User & Concrete Pain:** Payments/fintech maintainers migrating EOL Python 2.7 (`/` floor division, `str`/`bytes`) and GnuCOBOL `PIC 9(7)V99` fixed-point decimal logic (`research/problem-and-competitors.md` §4). `2to3` misses semantic drift; LLM rewrites silently introduce IEEE-754 float rounding bugs and game self-written tests.
- **Why It Beats Cliché #1 & 2025 Winners:** Replaces every fake part of draft `necrocode/`: deletes `billing_processor_2011.py` Py3 shims, deletes fake JS `:8080` math (`KW-07`), and removes `else: passed += 1`. Runs **real `cobc` + real `python2.7` binaries** against a **real FastAPI `Decimal` target** with multi-file `ast`/`cobc` symbol extraction.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/resurrection/requirements.md` in strict EARS syntax driving IDE **Correctness (PBT)** over penny-exact rounding invariants.
  - `.kiro/hooks/parity-verifier.json` (`"version": "v1"`, `PostFileSave` on `^modern_target/.*\.py$`) executing real cross-runtime differential fuzzing (exit `2` on `PreTaskExec`/`Stop` if `modern_target` is missing or diverges).
  - `.kiro/settings/mcp.json` running a genuine JSON-RPC 2.0 `ast_cobol_inspector` MCP server (real `initialize` + notification silence + dynamic AST parsing) + Kiro Crew `app.json` (`parity-auditor` & `decimal-guard` agents).
- **Multi-Actor / State-Change Loop & 100% Real Core:** Legacy Runtime Actor (`cobc` / `python2.7` subprocess) vs. Modern FastAPI Actor (`uvicorn`) challenged by a Property Fuzzer (`hypothesis`), gated by a human Sign-Off diff viewer. `--offline-fallback`: deterministic local subprocess run using bundled real COBOL/Py2.7 fixtures (zero cloud LLM calls required at runtime).
- **Stack Budget:** `2` runtime units (1 Python/FastAPI container bundling `gnucobol` + `python2.7` + 1 React/Vite SPA served statically by FastAPI = **1 deployable process**). Day-1 spike: run `cobc -x` + `python2.7` subprocess side-by-side from FastAPI.
- **First-20s Visual Hook:** Split-screen "Autopsy vs. Resurrection" ledger UI: feed a `$10,000.01` batch -> live `gnucobol` binary outputs `$325.01`, naive float API outputs `$325.009999` (RED `DRIFT DETECTED` alarm), then Kiro `Decimal` patch + `PostFileSave` hook turns all 100 fuzzed vectors green live.
- **4-Hour Falsifier:** Within 4 hours, if `python2.7` + `gnucobol` + FastAPI cannot boot cleanly in one free-tier Docker image or if free hosting cold-starts exceed 15s during judge requests, **pivot immediately** to C2/C10/C11.

---

#### C2. DeadWire — Extinct Binary Protocol & ANSI/BBS Museum-to-SDK Studio *(Clean New Concept)*
- **Plain-English One-Liner:** Decodes raw bytes from dead 1980s–90s systems like ANSI BBS terminals, FidoNet packets, and XMODEM frames in a live CRT workbench to generate and byte-test modern TypeScript and Python parsers.
- **Target Track & Bonus Stack:** **Resurrection** ($5k) + **Costume Contest** ($5k, alternate) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: 100% static React + TypeScript + WASM/Pyodide hosted free on Cloudflare Pages/Vercel/GitHub Pages through Jan 29, 2027—zero server sleep or API key expiry.)*
- **Narrow User & Concrete Pain:** Digital archivists, retro-computing museum curators, and industrial legacy-serial integrators trying to extract structured data from undocumented vintage binary frames and CP437/ANSI escape streams (`research/problem-and-competitors.md` §4). Static archives lose interactive state; LLMs hallucinate bit offsets.
- **Why It Beats Top-3 Clichés & 2025 Winners:** Echoes *Faxi*'s non-code resurrection spirit while combining *UnitSet*'s interactive tactile workbench. Zero LLM chat wrapper: an authentic deterministic CP437/ANSI state machine + binary frame dissector proves generated parsers against real `.ans`/`.pkt`/XMODEM captures byte-for-byte.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/protocol-decoder/requirements.md` (EARS byte-boundary invariants -> IDE PBT verifying `decode(encode(frame)) == frame`).
  - `.kiro/hooks/roundtrip-gate.json` (`v1` `PostFileSave` running TypeScript + Python parser round-trip test suites; `PreTaskExec` blocking if any byte offset fails).
  - `.kiro/settings/mcp.json` exposing `hex-dissector` MCP (`inspect_frame`, `fuzz_packet`) + `.kiro/powers/wire-formats/` (`plugin.json` + format skills loaded on keyword match) + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Authentic Vintage Terminal/Packet Engine <-> Kiro-Compiled TS/Python Parser <-> Adversarial Bit-Flip Fuzzer. `--offline-fallback`: entire WASM/TS engine and sample `.ans`/`.pkt` museum captures run 100% client-side with zero network dependency.
- **Stack Budget:** `1` runtime unit (Static React/TS + WASM web app; local Kiro Crew CLI/MCP for dev/judges). Day-1 spike: render a real multi-frame CP437 ANSI BBS file in Canvas/SVG + step through raw hex offsets live.
- **First-20s Visual Hook:** An authentic WCAG-safe amber-phosphor CRT terminal boots a real 1993 BBS screen on the left while a live byte-map highlights every escape sequence on the right—hovering any ANSI glyph highlights its exact hex bytes and live-compiles a typed parser test.
- **4-Hour Falsifier:** If building a real CP437/ANSI + FidoNet `.pkt` binary parser that produces genuinely usable typed TS/Python output takes >4 hours to feel intuitive to a non-retro-hobbyist judge (`Potential Impact 20%`), pivot to **C11** or **C10**.

---

#### C3. RunbookCrypt — Dead Incident Runbooks to Sandboxed Executable Recovery Drills
- **Plain-English One-Liner:** Turns dusty, half-broken Markdown incident runbooks into live recovery drills against a real sandboxed service so on-call engineers find rotted commands before a 3 AM outage.
- **Target Track & Bonus Stack:** **Resurrection** ($5k) + **Best Kiro Crew App** ($1k). *(Free-URL plan: 1 Python/FastAPI container on free PaaS hosting a safe sandboxed target + built React UI; fallback static replay mode if container sleeps.)*
- **Narrow User & Concrete Pain:** Solo/small-team on-call engineers whose Notion/GitHub Markdown runbooks silently rot (deprecated CLI flags, renamed endpoints, expired tokens) and fail mid-incident.
- **Why It Beats Top-3 Clichés & 2025 Winners:** Contrarian "anti-chatbot" angle: instead of an AI chat summarizing docs, it *executes* the dead runbook steps deterministically against a live sandbox and exposes exact command-rot failures.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/hooks/safety-guard.json` (`v1` **`PreToolUse`** command hook blocking dangerous shell verbs like `rm -rf`, `DROP TABLE`, `curl | sh` with exit code `2`).
  - `.kiro/specs/` compiling Markdown runbook blocks into EARS pre/post-condition assertions + wave-executed repair tasks.
  - `.kiro/settings/mcp.json` (`runbook-executor` MCP) + Kiro Crew `app.json` (`drill-runner` + `safety-warden` agents).
- **Multi-Actor / State-Change Loop & 100% Real Core:** Runbook Parser -> Safety Gatekeeper (`PreToolUse` allowlist) -> Live Sandboxed Target Service (`uvicorn` health/queue/DB state) -> Human Incident Sign-Off. `--offline-fallback`: deterministic local subprocess sandbox against bundled broken-service fixtures.
- **Stack Budget:** `2` runtime units (FastAPI drill runner + sandboxed local target app, or `1` FastAPI app mounting both + React UI). Day-1 spike: parse 1 real Markdown runbook and execute `curl`/HTTP assertions against a live fault-injected endpoint.
- **First-20s Visual Hook:** Load a "2023 Redis/API Outage Runbook" -> click **Exhume & Drill** -> Steps 1–2 pass live, Step 3 (`--legacy-flush`) fails in real time with `HTTP 400 / Exit 2`, and Kiro generates + re-verifies the repaired runbook step in 12 seconds.
- **4-Hour Falsifier:** If safely sandboxing arbitrary shell/HTTP commands for a public live URL without RCE security exposure proves risky on free hosting, downgrade to strict HTTP/JSON-only drills or pivot to **C4** (which embeds this cleanly as 1 of 2 Skeleton Crew apps).

---

### Category B: Skeleton Crew (`KW-03` — $5,000 Category; MUST Prove 2 Distinct Apps from 1 Lean Core)

#### C4. RuleSpine — One Deterministic Event-Sourced Core Powering (1) Incident Drill Console & (2) Tactical Hex-Dungeon Engine
- **Plain-English One-Liner:** A tiny event-sourced rules skeleton that powers two completely different offline-first apps: an engineering incident-drill runner and a turn-based tabletop dungeon encounter engine.
- **Target Track & Bonus Stack:** **Skeleton Crew** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: 100% client-side TypeScript + React + SQLite-WASM/IndexedDB hosted free on Cloudflare Pages/Vercel through Jan 29, 2027—zero backend cost or downtime.)*
- **Narrow User & Concrete Pain:** Multi-app product teams and template maintainers burned by *template drift* and *false sharing*—where editing App A's schema silently breaks App B, and bloated SaaS starters take days to strip down (`research/problem-and-competitors.md` §4).
- **Why It Beats Cliché #3 & 2025 Winners:** Directly mirrors *Impulse Kit* (3 cognitive apps on 1 engine) and *InteractionKit* ($30k Grand Prize, 2 divergent apps on 1 skeleton). App 1 (DevOps Incident Drill Replay) and App 2 (Turn-Based Hex Dungeon Combat) have zero shared UI or domain nouns—proving the `<500 LOC` deterministic reducer + undo/time-travel + EARS invariant core truly generalizes.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/core-spine/requirements.md` (EARS determinism, replay-equivalence, and isolation invariants verified by IDE **PBT**).
  - `.kiro/hooks/boundary-guard.json` (`v1` **`PostFileSave`** + **`PreTaskExec`**) running an import-graph linter that physically blocks (`exit 2`) any App 1 <-> App 2 cross-import or core mutation breaking either app's test suite!
  - `.kiro/steering/` (`fileMatch` per `apps/incident-drill/**` vs `apps/hex-dungeon/**`) + `.kiro/settings/mcp.json` (`spine-inspector` MCP listing state-transition graphs & PBT traces) + Kiro Crew `app.json` (`core-architect`, `drill-builder`, `dungeon-builder`).
- **Multi-Actor / State-Change Loop & 100% Real Core:** Core Spine Engine <-> App 1 (Fault-Injected Service State + Responder Actions) & App 2 (Enemy AI + Tactical Grid State) + Time-Travel Replay Verifier. `--offline-fallback`: 100% local deterministic execution in browser + `vitest` CLI.
- **Stack Budget:** `1` runtime unit (monorepo Vite/React/TS SPA serving `/incident-drill` and `/hex-dungeon` from `@rulespine/core`, plus optional local Kiro MCP). Day-1 spike: prove `@rulespine/core` reducer + snapshot replay runs both a HTTP-drill state machine and a 6x6 hex combat turn in <200 LOC.
- **First-20s Visual Hook:** Side-by-side split launcher: left pane executes a live API outage recovery drill with rollback time-travel; right pane plays a haunted tactical hex-dungeon turn using the *exact same live event-log scrubber* at the bottom—then one click triggers the Kiro boundary hook catching a deliberate cross-app import violation.
- **4-Hour Falsifier:** If building **two** cohesive, polished UIs (`Design 20%`) within 9.7 days forces either app to look skeletal or rushed, drop the 2nd app or pivot to **C10**/**C11**.

---

#### C5. GateFrame — One Invariant-Sandbox Skeleton Powering (1) Haunted UI A11y Gatekeeper & (2) Webhook Retry-Storm Simulator
- **Plain-English One-Liner:** A browser-sandbox rule-checking skeleton that powers two separate developer tools: a live dark-mode accessibility auditor and a webhook retry-storm simulator.
- **Target Track & Bonus Stack:** **Skeleton Crew** ($5k) + **Costume Contest** (theme craft) + **Best Kiro Crew App** ($1k). *(Free-URL plan: 100% client-side Vite/React + Web Worker sandbox on Cloudflare Pages/Vercel through Jan 29, 2027.)*
- **Narrow User & Concrete Pain:** Frontend/backend engineers shipping dark-theme UIs without checking contrast/flash rules (`research/problem-and-competitors.md` §4) and backend teams deploying webhook consumers that duplicate charges under out-of-order retries.
- **Why It Beats Cliché #3:** Two genuinely orthogonal engineering domains (CSS/DOM visual safety vs. idempotent HMAC webhook state machines) sharing a single deterministic trace-assertion & replay-harness skeleton (`@gateframe/core`).
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/gateframe-core/` EARS requirements for deterministic pass/fail invariant reports + IDE PBT.
  - `.kiro/hooks/` (`v1` `PostFileSave` running both apps' invariant suites; `PreToolUse` blocking boundary leaks).
  - `.kiro/powers/gateframe-packs/` (`plugin.json` + domain skills for `a11y-rules` and `webhook-chaos`) + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Rule Engine Actor vs. Target Artifact (live DOM/SVG frame or live webhook handler worker) vs. Chaos/Fuzz Injector. `--offline-fallback`: runs 100% in-browser via Web Workers with real CSS/luminance math and real WebCrypto HMAC-SHA256 signing.
- **Stack Budget:** `1` runtime unit (Static React/TS + Web Workers). Day-1 spike: prove WebCrypto HMAC + chaos order-shuffler AND Canvas luminance flash-rate analyzer share the same `@gateframe/core` assertion runner.
- **First-20s Visual Hook:** Toggle between two tabs on one shared "Invariant Heartbeat" footer: Tab 1 flashes an unsafe spooky banner and instantly flags `4.2 flashes/sec — WCAG 2.3.1 FAIL`; Tab 2 fires 5 shuffled duplicate `invoice.paid` HMAC webhooks and catches a double-credit race condition.
- **4-Hour Falsifier:** If judges perceive the pairing of "A11y UI + Webhooks" as disjointed rather than unified (`Design 20%` coherence), pivot to **C4** or **C10**.

---

#### C6. PennyCrypt — One Fixed-Point Ledger Skeleton Powering (1) Freelance Tax-Receipt Vault & (2) Group Split-Escrow Settler
- **Plain-English One-Liner:** A zero-rounding-error integer ledger skeleton that runs two distinct money apps: a solo freelancer's tax-deduction vault and a multi-person group trip & bill settler.
- **Target Track & Bonus Stack:** **Skeleton Crew** ($5k) + **Best Startup Project** (only if verified) + **Best Kiro Crew App** ($1k). *(Free-URL plan: 100% client-side React + SQLite-WASM/OPFS on Cloudflare Pages/Vercel through Jan 29, 2027.)*
- **Narrow User & Concrete Pain:** Solo freelancers reconciling mixed-currency receipts and groups settling shared trip expenses where float arithmetic loses pennies or leaves unsettled graph cycles.
- **Why It Beats Cliché #3:** Not a CRUD table clone: App 1 uses double-entry tax-category rules + CSV/receipt import; App 2 uses a min-cash-flow debt-simplification graph solver over exact integer cents—both proven invariant-safe by the shared `@pennycrypt/ledger` core.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/ledger-core/requirements.md` EARS conservation-of-value laws (`sum(debits) == sum(credits)`) verified by **100+ IDE PBT tests**.
  - `.kiro/hooks/ledger-invariant.json` (`v1` `PostFileSave` blocking `float` usage in ledger files and running conservation PBT).
  - `.kiro/settings/mcp.json` (`ledger-verifier` MCP) + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Payer/Payee Actors -> Min-Cash-Flow Graph Solver / Tax Rule Engine -> Conservation-of-Value Verifier. `--offline-fallback`: local SQLite-WASM + bundled anonymized CSV/receipt fixtures.
- **Stack Budget:** `1` runtime unit (Static React/TS + SQLite-WASM). Day-1 spike: prove conservation-of-cents PBT passes across 1,000 random multi-party splits and tax splits.
- **First-20s Visual Hook:** Drop a messy multi-currency receipt batch -> watch the debt-simplification graph collapse 14 tangled IOUs into 3 exact transfers with `$0.00` penny drift.
- **4-Hour Falsifier:** If fintech/expense UIs feel too mundane for *Kiroween*'s seasonal flavor (`Design 20%` thematic appeal) compared to C4/C10/C11, drop from shortlist.

---

### Category C: Frankenstein (`KW-03` — $5,000 Category; Incompatible Tech Chimera)

#### C7. EchoTrace — AST Execution Profiler + Spatial WebAudio + Screen-Reader Trace Microscope
- **Plain-English One-Liner:** Stitches a live code execution tracer, spatial 3D WebAudio earcons, and a keyboard-first ARIA tree so blind or eyes-free developers can hear and step through bugs, loops, and bottlenecks without reading logs.
- **Target Track & Bonus Stack:** **Frankenstein** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: 100% browser-based Pyodide/JS AST tracer + WebAudio API on Cloudflare Pages/Vercel through Jan 29, 2027.)*
- **Narrow User & Concrete Pain:** Blind, low-vision, and eyes-free developers forced to wade through linear screen-reader walls of stack-trace text where indentation, recursion depth, and hot loops are invisible (`Potential Impact 20%`).
- **Why It Beats Top-3 Clichés & 2025 Winners:** Genuinely incompatible technologies (AST/trace profiler + spatial WebAudio synthesizer + WCAG ARIA treegrid) fused into a humane developer tool—not an AI chat wrapper.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/echotrace/` EARS latency/audio-mapping invariants (e.g., max polyphony, deterministic pitch-to-depth mapping, zero overlapping speech collisions).
  - `.kiro/steering/aria-audio-rules.md` (`fileMatch` locking keyboard shortcuts & `aria-live` politeness rules) + `.kiro/hooks/` (`v1` `PostFileSave` running axe-core + keyboard-traversal tests).
  - `.kiro/settings/mcp.json` (`trace-sonifier` MCP) + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Real Python/JS Code Runner (`Pyodide` / `vm` trace hooks) -> Event Graph Builder -> Spatial Audio & ARIA Tree Renderer -> Keyboard Navigator. `--offline-fallback`: 100% browser-native execution with bundled real buggy recursion/N+1-loop scripts.
- **Stack Budget:** `1` runtime unit (Static React/TS + Pyodide WASM + WebAudio). Day-1 spike: trace a real recursive Python function in Pyodide and emit distinct spatial WebAudio tones per call depth on arrow-key step.
- **First-20s Visual Hook:** Run a real N+1 query / infinite-recursion bug -> an interactive waveform + eerie sonar radar pulses in real time as arrow keys step deeper into the haunted call stack, letting you *hear* the loop spike before the UI highlights the exact line.
- **4-Hour Falsifier:** If WebAudio cues sound gimmicky or confusing rather than immediately legible in a `< 3 min` narrated video (`Presentation 20%`), pivot to **C8** or **C11**.

---

#### C8. WireStitch — Binary/Syslog Capture + WASM Protocol Dissector + Interactive Time-Travel Node Graph
- **Plain-English One-Liner:** Connects raw binary/syslog/webhook captures, a sandboxed WASM protocol parser, and an interactive node-graph timeline so developers can step backward through cross-service failures byte by byte.
- **Target Track & Bonus Stack:** **Frankenstein** ($5k) + **Best Kiro Crew App** ($1k). *(Free-URL plan: 100% browser-based React/SVG + Rust/WASM or TS parser on Cloudflare Pages/Vercel through Jan 29, 2027.)*
- **Narrow User & Concrete Pain:** Backend and IoT engineers debugging multi-hop failures where an upstream binary/syslog/webhook payload mutates across services and static JSON mocks hide truncation and encoding bugs (`research/problem-and-competitors.md` §4).
- **Why It Beats Top-3 Clichés & 2025 Winners:** Stitches 3 incompatible worlds—binary hex framing, deterministic state-machine replay, and visual SVG causal graphs—into one zero-install browser lab.
- **Kiro Load-Bearing Mechanism:**
  - **Kiro Powers (`.kiro/powers/syslog-power/`, `.kiro/powers/webhook-power/`):** Each "body part" of the chimera lives in its own Power (`plugin.json` + `SKILL.md` + `mcp.json`) so Kiro loads adapter rules only on keyword activation (`research/sponsor-technology.md` §2.4).
  - `.kiro/hooks/` (`v1` `PostFileSave` running cross-seam contract replay tests) + EARS PBT invariants + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Binary/Capture Ingestor -> WASM Dissector -> Contract Router -> Time-Travel Scrubber. `--offline-fallback`: real bundled `.pcap`/RFC5424 syslog/webhook byte captures dissected live in browser.
- **Stack Budget:** `1` runtime unit (Static React/TS + WASM). Day-1 spike: dissect a real RFC5424 syslog + binary framing stream and scrub forward/backward across 3 stitched node states.
- **First-20s Visual Hook:** Drop a real corrupted payload capture -> watch the 3-node anatomical "Frankenstein" pipeline light up, freeze at the exact node where a UTF-8 byte truncated, and scrub backward in time to see the raw hex before/after.
- **4-Hour Falsifier:** If binary capture dissection feels too close to Wireshark/Postman without an immediate "wow" difference in the first 20 seconds, pivot to **C9** or **C11**.

---

#### C9. Paper2Schema — Handwritten Sketch/Form Vision + Deterministic Relational Solver + Live SQLite Playground
- **Plain-English One-Liner:** Turns a photo of a messy whiteboard table or paper intake form into a mathematically normalized SQLite database and live working web form in seconds.
- **Target Track & Bonus Stack:** **Frankenstein** ($5k) + **Resurrection** (paper-to-digital) + **Best Kiro Crew App** ($1k). *(Free-URL plan: 1 FastAPI container or static React + SQLite-WASM; note: live vision OCR requires either free/local Tesseract/ONNX in browser or an API key—careful on Jan 29 key budget!)*
- **Narrow User & Concrete Pain:** Operations/community teams and hackathon/startup builders stuck transcribing paper intake forms or whiteboard data models into SQL schemas and CRUD forms without normalizing repeating groups or foreign keys.
- **Why It Beats Top-3 Clichés & 2025 Winners:** Inspired by *Faxi*'s physical-to-digital magic, but stitches **client-side OCR/image edge detection + a real relational dependency/normalization solver (3NF decomposition) + live SQLite-WASM query & form runner**.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/schema-normalizer/requirements.md` (EARS 3NF lossless-join & foreign-key invariants verified via IDE PBT).
  - `.kiro/hooks/` (`v1` `PostFileSave` verifying generated SQLite DDL compiles cleanly and passes round-trip insert/select tests).
  - `.kiro/settings/mcp.json` (`sqlite-normalizer` MCP) + Kiro Crew `app.json`.
- **Multi-Actor / State-Change Loop & 100% Real Core:** Image/Sketch Extractor -> Deterministic 3NF Normalizer -> Live SQLite-WASM Engine -> Human Field-Type Reviewer. `--offline-fallback`: bundled real whiteboard/form photos + deterministic OCR/structured-JSON fallback if no vision API key is present.
- **Stack Budget:** `1–2` runtime units (Static React + SQLite-WASM + Tesseract.js/ONNX, or FastAPI vision proxy). Day-1 spike: feed 1 real messy table sketch/photo -> extract columns -> run 3NF solver -> execute real `INSERT`/`JOIN` in SQLite-WASM.
- **First-20s Visual Hook:** Upload a crooked whiteboard photo of "Patient Visits + Meds" -> watch repeating columns split live into normalized `patients`, `visits`, and `prescriptions` SQLite tables with a real working data-entry form ready to insert rows at `0:18`.
- **4-Hour Falsifier:** If client-side OCR (`Tesseract.js`) fails on messy handwriting and cloud vision keys risk failing free public judging through Jan 29, 2027, pivot to **C10** or **C11**.

---

### Category D: Costume Contest (`KW-03` — $5,000 Category; Haunting, Polished, Accessible UI Craft)

#### C10. SeanceUI — Haunted Accessibility Compiler & Calm-Parity Workbench
- **Plain-English One-Liner:** A live Halloween UI workbench that lets designers build glowing SVG ghosts, fog, and CRT effects while measuring contrast and flash rates in real time and enforcing a one-click calm mode.
- **Target Track & Bonus Stack:** **Costume Contest** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: 100% static React + TypeScript + SVG/Canvas hosted free on Cloudflare Pages/Vercel/GitHub Pages through Jan 29, 2027—zero backend, zero expiring keys.)*
- **Narrow User & Concrete Pain:** Frontend/UI engineers building spooky, gaming, or dark-mode interfaces who accidentally ship `<4.5:1` contrast over textured backgrounds, >3 Hz strobe flashes (WCAG SC 2.3.1 seizure hazard), and vestibular-triggering animations missing `prefers-reduced-motion` (`KW-08`, `research/problem-and-competitors.md` §4).
- **Why It Beats Cliché #3 & 2025 Winners:** Directly turns *Costume Contest*'s biggest cliché (inaccessible neon glow-boxes) into the core product! Pairs *Kiroween Invitation*'s bespoke accessible SVG craft with real pixel/luminance math (WCAG 2.2 relative luminance + APCA + frame-by-frame flash-Hz meter) and a genuine CSS/Token Compiler.
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/seance-tokens/requirements.md` (EARS accessibility invariants: `>=4.5:1` body contrast, `<=3.0` flashes/sec, 100% `@media (prefers-reduced-motion: reduce)` parity -> IDE **PBT**).
  - `.kiro/hooks/a11y-gate.json` (`v1` `PostFileSave` auditing theme/component CSS & SVG files; `PreTaskExec` / `Stop` exiting `2` if any exported theme fails contrast or flash limits).
  - `.kiro/settings/mcp.json` (`wcag-telemetry` MCP auditing arbitrary pasted HTML/CSS/tokens) + `.kiro/steering/` (`fileMatch` on `src/themes/**`) + Kiro Crew `app.json` (`contrast-auditor`, `motion-warden`, `svg-crafter`).
- **Multi-Actor / State-Change Loop & 100% Real Core:** Theme/SVG Crafter <-> Real Luminance & Frame-Flash Telemetry Engine (samples actual Canvas/CSS transitions per second) <-> Kiro Blocking Hook & Token Exporter (`CSS variables` / `Tailwind` / `React`). `--offline-fallback`: 100% browser-native deterministic computation; CLI MCP runs locally with zero external APIs.
- **Stack Budget:** `1` runtime unit (Static React/TS SPA + local Kiro MCP/Crew). Day-1 spike: build bespoke interactive SVG haunted lantern/ghost scene + live `requestAnimationFrame` luminance-delta flash meter + real contrast calculator + instant Calm Mode parity toggle.
- **First-20s Visual Hook:** Opens on an atmospheric, tactile haunted control deck (glowing SVG phantom + fog + live oscilloscope flash-Hz gauge). Drag the "Lightning Intensity" slider past safe bounds -> the live telemetry needle hits `3.4 Hz` (`SC 2.3.1 BLOCKED`), Kiro's hook rejects the export, and clicking **Auto-Exorcise & Calm Parity** snaps luminance & motion into certified green WCAG compliance while keeping the spooky mood intact.
- **4-Hour Falsifier:** If judges view a design-token/a11y workbench as "tool for designers only" with lower everyday `Potential Impact (20%)` than a general developer tool, combine or compare against **C11** in Stage 2B.

---

#### C11. CryptGraph — Real Git & AST Dead-Code Isometric Graveyard + Safe-Prune Bench
- **Plain-English One-Liner:** Turns any real codebase's unreachable functions, stale files, and circular imports into an interactive haunted graveyard where clicking a tombstone reveals real callers and lets you safely delete dead code.
- **Target Track & Bonus Stack:** **Costume Contest** ($5k) OR **Resurrection** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: Static React/TS + client-side Tree-sitter WASM/TypeScript compiler API + GitHub REST API + bundled real OSS snapshots for instant zero-rate-limit demos on Cloudflare Pages/Vercel—or 1 lightweight FastAPI + React deploy.)*
- **Narrow User & Concrete Pain:** Maintainers of growing Python/TypeScript repos afraid to delete unused helpers, orphaned routes, and circular dependency tangles because naive `grep` misses dynamic/re-exported callers (`Impact 20%`).
- **Why It Beats Top-3 Clichés & 2025 Winners:** Unites *Costume Contest* (`Design 20%`) with undeniable developer utility (`Impact 20%`) and real static analysis (`Tech Implementation 20%`). Zero fake static HTML graphs: computes actual AST symbol reference graphs, cyclomatic tangles, and staleness from real source files!
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/dead-code-graph/requirements.md` (EARS graph invariants: zero false-positive deletion of exported/entry-point symbols -> IDE **PBT** over synthetic AST graphs).
  - `.kiro/hooks/safe-prune-gate.json` (`v1` `PostFileSave` + `PreTaskExec` verifying tests pass after any tombstone prune; `Stop` blocking if dangling imports are introduced).
  - `.kiro/settings/mcp.json` (`crypt-ast` MCP exposing `scan_dead_symbols`, `trace_callers`, `verify_prune`) + `.kiro/steering/` (`fileMatch` per Python/TS analyzer) + Kiro Crew `app.json` (`grave-scanner`, `caller-tracer`, `prune-verifier`).
- **Multi-Actor / State-Change Loop & 100% Real Core:** AST Call-Graph Scanner <-> Entrypoint/Re-export Resolver <-> Safe-Prune Diff & Test Verifier <-> Human Maintainer Sign-Off (never auto-deletes without explicit sign-off). `--offline-fallback`: runs 100% client-side in-browser on bundled real multi-file Python/TS repos + user-pasted/uploaded `.zip`/files (zero GitHub rate-limit failure during judging!).
- **Stack Budget:** `1` runtime unit if browser-WASM (`ts` + `web-tree-sitter` in React/Vite) or `2` units (`FastAPI` AST/Git analyzer + React UI). Browser-first + optional FastAPI gives zero-cost 100% uptime through Jan 29, 2027! Day-1 spike: parse a real 20-file TypeScript/Python repo into an interactive SVG tombstone map showing 5+ real dead symbols and live caller inspection.
- **First-20s Visual Hook:** Paste a real repo (or click a pre-loaded real OSS repo) -> within 5 seconds, a bespoke, WCAG-safe isometric SVG graveyard rises from the code: weathered tombstones sized by dead LOC, glowing spectral chains marking real circular imports, and clicking any tombstone opens the real AST caller trace + a one-click verified cleanup patch.
- **4-Hour Falsifier:** If client-side `web-tree-sitter` / TypeScript AST parsing in browser hits bundle/CORS snags or produces noisy false positives on dynamic frameworks within 4 hours, run the AST parser in a single Python FastAPI backend (`uvicorn` + React static build = 1 process) or pivot to **C10**.

---

#### C12. PhantomDiff — X-Ray Ghost Overlay for DOM Layout, Contrast & Focus-Order Regressions
- **Plain-English One-Liner:** Overlays translucent "ghost" snapshots of your web app's layout, text contrast, and keyboard tab order across edits so UI teams catch clipped labels, layout shifts, and focus traps before users hit them.
- **Target Track & Bonus Stack:** **Costume Contest** ($5k) + **Best Kiro Crew App** ($1k) + **Best Demo** ($1k). *(Free-URL plan: 100% static React/TS dual-sandbox iframe inspector hosted free on Cloudflare Pages/Vercel through Jan 29, 2027.)*
- **Narrow User & Concrete Pain:** Frontend developers shipping fast AI-generated UI edits where unit tests stay green while layouts shift (`CLS`), buttons clip on mobile, or keyboard `Tab` order breaks (`research/judges-winners-and-rubric.md` — *Kiroween Invitation* lesson: *"Green tests were not enough"*).
- **Why It Beats Top-3 Clichés & 2025 Winners:** Directly operationalizes *Kiroween Invitation*'s winning insight into a reusable visual tool. Instead of static screenshots, inspects live DOM bounding boxes, computed contrast ratios, and `tabIndex`/focusable order inside real rendered views and emits Kiro **`Bugfix Spec`** (`bugfix.md`) files!
- **Kiro Load-Bearing Mechanism:**
  - `.kiro/specs/phantom-diff/bugfix.md` & `requirements.md` using Kiro's native **Bugfix Spec** EARS format (`Current Behavior` / `Expected Behavior` / `SHALL CONTINUE TO`) (`research/sponsor-technology.md` §2.1).
  - `.kiro/hooks/visual-regression-gate.json` (`v1` `PostFileSave` triggering Playwright/headless DOM layout + focus-order diff checks).
  - `.kiro/settings/mcp.json` (`dom-xray` MCP) + Kiro Crew `app.json` (`snapshot-capturer`, `focus-auditor`, `bugfix-author`).
- **Multi-Actor / State-Change Loop & 100% Real Core:** Baseline DOM Snapshot Actor vs. Mutated DOM Actor -> Bounding-Box / Contrast / Focus-Graph Differ -> Kiro Bugfix Spec Emitter. `--offline-fallback`: live sandboxed `iframe` DOM inspection in-browser with real HTML/CSS fixtures (zero external Playwright server required for public URL).
- **Stack Budget:** `1` runtime unit (Static React/TS + live iframe DOM/CSS inspector; optional local Playwright MCP for Kiro IDE). Day-1 spike: load two real HTML/CSS versions in sandboxes and draw an interactive translucent SVG "ghost diff" highlighting shifted bounding boxes and broken tab order.
- **First-20s Visual Hook:** Two versions of a checkout card sit under a draggable "Ectoplasm X-Ray" lens—sweeping the lens reveals glowing ghost outlines of shifted buttons (`+18px CLS`), flags a `2.8:1` contrast drop, draws a tangled red spectral thread across a broken `Tab` order loop, and generates a valid Kiro `bugfix.md` spec in one click.
- **4-Hour Falsifier:** If cross-origin `iframe` restrictions prevent inspecting arbitrary external URLs on the live public site (forcing users to paste HTML/CSS or choose loaded templates), check whether HTML/CodePen-style live editor input feels rich enough vs. **C11**/**C10**.

---

## Step 2: Comparative Gate & Rubric Matrix + Top-4 Shortlist

### Gate & 2026 Rubric Check (`G1–G7` + `5 × 20%` Pillars)

| ID | Category (+ Bonuses) | Hard Gates `G1–G7` | Impact (20%) | Tech / Kiro (20%) | Design (20%) | Innovation (20%) | Presentation (20%) | Free URL Jan 29 |
|---|---|---|---|---|---|---|---|---|
| **C11 CryptGraph** | **Costume** or **Resurrection** (+Crew, +Demo) | **PASS** (1–2 units, real AST/Git) | **5** (every dev has dead code) | **5** (AST MCP + PBT + hooks + Crew) | **5** (interactive SVG graveyard) | **4.5** (tactile spatial code necromancy) | **5** (5s repo -> graveyard hook) | **High** (SPA/WASM or 1 FastAPI) |
| **C10 SeanceUI** | **Costume Contest** (+Crew, +Demo) | **PASS** (1 unit, real math) | **4** (niche UI/a11y devs) | **5** (AST/CSS MCP + blocking hooks + PBT) | **5** (bespoke SVG + Calm parity) | **5** (inverts Costume cliché) | **5** (live flash-Hz needle hook) | **Very High** (100% static SPA) |
| **C4 RuleSpine** | **Skeleton Crew** (+Crew, +Demo) | **PASS** (1 unit, 2 distinct apps) | **4.5** (dev + template teams) | **5** (boundary hook `exit 2` + PBT) | **4** (2 UIs = higher polish load) | **4.5** (Ops Drill + Hex Dungeon) | **4.5** (split-screen dual replay) | **Very High** (100% static SPA) |
| **C12 PhantomDiff** | **Costume Contest** (+Crew, +Demo) | **PASS** (1 unit, real DOM/focus) | **4.5** (every frontend dev) | **4.5** (`bugfix.md` + DOM MCP) | **5** (X-ray ghost lens UI) | **4.5** (visual focus/layout diff) | **4.5** (lens sweep demo) | **Very High** (100% static SPA) |
| **C2 DeadWire** | **Resurrection** (+Crew, +Demo) | **PASS** (1 unit, real WASM) | **3.5** (preservationists/retro) | **4.5** (Powers + byte-roundtrip PBT) | **5** (authentic phosphor CRT) | **5** (museum-to-SDK studio) | **4.5** (BBS boot -> hex dissect) | **Very High** (100% static SPA) |
| **C7 EchoTrace** | **Frankenstein** (+Crew, +Demo) | **PASS** (1 unit, Pyodide+Audio) | **4** (a11y/eyes-free devs) | **4.5** (Pyodide AST + axe hooks) | **4** (audio-first, visual radar) | **5** (AST + WebAudio + ARIA) | **4** (audio demos need tight mix) | **Very High** (100% static SPA) |
| **C8 WireStitch** | **Frankenstein** (+Crew) | **PASS** (1 unit) | **4** (backend/IoT) | **4.5** (multi-Power architecture) | **4** (node graph) | **4** (protocol time-travel) | **4** (less instant than C11/C10) | **Very High** |
| **C9 Paper2Schema** | **Frankenstein** (+Crew) | **CONDITIONAL** (OCR key/accuracy) | **4.5** | **4** | **4** | **4.5** | **4.5** | **Medium** (OCR deps) |
| **C1 NecroCode v2** | **Resurrection** (+Crew) | **PASS** (if Docker free tier holds) | **4** (crowded domain) | **4.5** | **3.5** (ledger tables) | **3** (nearest to Cliché #1) | **4** | **Medium** (container cold-start) |
| **C3 RunbookCrypt** | **Resurrection** (+Crew) | **CONDITIONAL** (public shell risk) | **4.5** | **4.5** | **3.5** | **4** | **4** | **Medium** (sandbox safety) |
| **C5 GateFrame** | **Skeleton Crew** (+Crew) | **PASS** | **4** | **4.5** | **4** | **4** | **4** | **Very High** |
| **C6 PennyCrypt** | **Skeleton Crew** (+Crew) | **PASS** | **4** | **4.5** | **3** (low Kiroween vibe) | **3.5** | **3.5** | **Very High** |

---

### Top-4 Shortlisted Contenders (For Stage 2B Stress-Testing)

1. **#1 — C11. CryptGraph (Real Git & AST Dead-Code Isometric Graveyard + Safe-Prune Bench)**
   - **Strongest Evidence:** Solves a universal real-world engineering pain (`Potential Impact 20%`), delivers an unforgettable, bespoke, WCAG-safe haunted UI (`Design 20%` + `Presentation 20%`), runs real AST/call-graph + Git analysis + safe-prune verification (`Tech Implementation 20%`, zero fake stubs), and naturally fits either **Costume Contest** or **Resurrection** plus **Best Kiro Crew App ($1k)** + **Best Demo ($1k)**.
   - **Key Risk:** Browser-based multi-file parsing (`TypeScript` compiler API + `web-tree-sitter` for Python) vs. 1 FastAPI backend needs a Day-1 4-hour spike so public repos/uploads parse cleanly in <3s with zero rate-limit failures through Jan 29, 2027.

2. **#2 — C10. SeanceUI (Haunted Accessibility Compiler & Calm-Parity Workbench)**
   - **Strongest Evidence:** Highest certainty on `Design (20%)`, `Presentation (20%)`, and **100% free static uptime through Jan 29, 2027**. Directly turns Kiroween's #1 Costume Contest failure mode (inaccessible flashing neon dark mode) into an interactive live telemetry workbench + real CSS/Tailwind/React token compiler backed by Kiro blocking hooks and PBT.
   - **Key Risk:** Judges on `Potential Impact (20%)` may ask if it helps beyond Halloween/dark-mode UIs unless it clearly supports auditing *any* pasted CSS/HTML/design-token system.

3. **#3 — C4. RuleSpine (Event-Sourced Core Powering: Incident Drill Console + Tactical Hex-Dungeon Engine)**
   - **Strongest Evidence:** Proven $30k *InteractionKit* / *Impulse Kit* **Skeleton Crew** blueprint: 2 genuinely distinct, immediately playable apps on 1 `<500 LOC` EARS-verified core, with Kiro `PreTaskExec`/`PostFileSave` boundary hooks physically enforcing zero cross-app imports.
   - **Key Risk:** Solo-building two distinct polished UIs inside 9.7 days increases execution risk on `Design (20%)`.

4. **#4 — C12. PhantomDiff (X-Ray Ghost Overlay for DOM Layout, Contrast & Focus-Order Regressions)**
   - **Strongest Evidence:** Directly embodies *Kiroween Invitation*'s winning thesis (*"Green unit tests didn't catch layout/UI regressions"*), visually unforgettable X-ray ghost lens hook in <20s, native Kiro **Bugfix Spec (`bugfix.md`)** integration, and 100% free static hosting.
   - **Key Risk:** Browser same-origin policy restricts inspecting arbitrary external live URLs without a proxy/extension, so the web demo must rely on rich live code/component sandboxes or dual-DOM snapshot JSON uploads.
