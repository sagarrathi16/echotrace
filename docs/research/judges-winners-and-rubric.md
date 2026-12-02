# Kiroween Hackathon — Judging Rubric, Public Judges, Past Winners & Existing Scaffold Audit

> **Prepared by:** Stage 1 Judging, Rubric & Past-Winners Analyst (`kiro-rubric-winners`)
> **Event:** Kiroween Hackathon (`https://kiroween2026.devpost.com/` — 2026 edition; `https://kiroween.devpost.com/` — 2025 edition)
> **Access Date:** `2026-11-25`
> **Scope & Evidence Standard:** All claims are labeled `FACT`, `INFERENCE`, or `ASSUMPTION`. Devpost URLs returned HTTP `403` to automated `urllib` requests, so Devpost facts come from live web-search indexing (`metadata/write-up`, NOT `watched` video), while `Kiro-InteractionKit` README and all `workspace/hackathons/kiroween/necrocode/` files were inspected directly.

---

## 1. Official Kiroween Judging Rubric & Weights

### 1.1 Kiroween 2026 Official Rubric (`FACT`)

According to the official Kiroween 2026 Devpost rules (`https://kiroween.devpost.com/`, accessed `2026-11-25`), submissions pass a Stage 1 viability/eligibility check and are scored in Stage 2 on **five equally weighted criteria (20% / 10 points each, 50 points total)**:

| # | Criterion | Weight | Official Evaluation Questions (from Devpost) |
|---|---|---:|---|
| 1 | **Potential Impact** | **20%** (10 pts) | Does the project make a credible case for solving a real problem for a real audience? Does the solution address that problem based on what is demonstrated? How useful, intuitive, and accessible is it? Would someone actually use this? |
| 2 | **Technological Implementation** | **20%** (10 pts) | How thoroughly and skillfully does the project use Kiro (specs, agent hooks, steering docs, MCP, vibe coding, CLI/Kiro Crew)? Was there a thoughtful strategy to AI development, deep understanding of Kiro features, and impactful tool variety? Is the required `/.kiro` directory present at repo root? |
| 3 | **Design** | **20%** (10 pts) | Does the project deliver a complete, coherent product experience rather than a basic technical PoC? Is the UI/UX intuitive, polished, and intentional (and thematically strong where applicable)? |
| 4 | **Innovation / Idea** | **20%** (10 pts) | How creative, original, and novel is the concept? How does it differ from existing concepts, and are unusual technologies or public datasets/resources combined uniquely? |
| 5 | **Presentation** | **20%** (10 pts) | Does the `< 3 min` demo video clearly show the project working end-to-end? Does the pitch communicate what problem is solved, who it is for, and why it matters? Is it easy to follow, creative, and memorable? |

- **Edition Delta (`FACT`):** Earlier 2025 Kiro events (*Code with Kiro* and initial *Kiroween 2025* summaries) emphasized three core pillars (*Potential Value*, *Implementation*, *Quality of the Idea*). Kiroween 2026 explicitly elevates **Design (20%)** and **Presentation (20%)** into equal-weight pillars alongside Impact, Implementation, and Innovation.
- **Strategic Implication (`INFERENCE`):** A clever backend or CLI script with weak UX/UI or a rushed screen recording now loses **40% of available rubric weight** (`Design` + `Presentation`). Conversely, a spooky skin over shallow tech loses **40%** (`Technological Implementation` + `Potential Impact`).

### 1.2 Principal Quality Model Overlay (`INFERENCE`, Secondary Sanity-Check)

Per `docs/quality-model.md`, official Devpost weights govern, while **Principal Hard Gates (`G1–G7`)** sit *above* weighted math as automatic `NO-GO` filters:
- **G1 Eligibility & Rules:** New project built in window, public GitHub repo (explicitly not GitLab/BitBucket), OSI license, `/.kiro` root folder, video `< 3` min.
- **G2 Sponsor Load-Bearing Test:** Kiro primitives (`specs`, `hooks`, `steering`, `MCP`, `Powers`/CLI) must materially shape the architecture or workflow—not be cosmetic `.kiro/` files generated after coding.
- **G3 Anti-Cliché & Crowd-Separation:** Must reject obvious first-thought ideas and offer a sharp, non-obvious wedge.
- **G4 Real-Brain Execution (Anti-Stub):** Zero fake JS math, zero `else: passed += 1` dry-run pass masks, zero `time.sleep()` or static-HTML telemetry.
- **G5 Stack-Budget & Clean-Room Boot:** Target `<= 2` runtime processes with deterministic 1-command boot.
- **G6 Multi-Actor / Meaningful HITL:** Distinct actors/agents/pipelines challenge or transform real state with meaningful human sign-off.
- **G7 Demo Velocity & Safety:** Observable transformation in `<= 120s` (hook in first `20s`), zero exposed secrets/PII.

---

## 2. Public Judge Domain Lens

All profiles below reflect only **public professional roles, organizations, and domains** surfaced in Kiroween Devpost listings (`FACT`, accessed `2026-11-25`). No private profiling is included.

| Name | Public Role & Organization | Domain Expertise | What They Scrutinize (`INFERENCE`) |
|---|---|---|---|
| **Massimo Re Ferre** | Sr. Principal Product Manager, **Kiro** | Developer tools PM, cloud-native workflows, spec-driven AI dev | Does Kiro's spec/steering/hook workflow solve a real developer or product bottleneck rather than forcing contrived Kiro usage? |
| **Floor Mesters** | Sr. Manager, UX, **Kiro** | Developer & product UX, interaction design | **Design (20%)** & **Presentation (20%)**: Is this a cohesive, intentional product experience or an ugly dev demo? |
| **Zezhen Xu** | Software Dev Engineer, **Kiro** | Kiro IDE internals, agent execution, MCP/hooks | Real `.kiro/` mechanics: valid hook schemas, real MCP tool calls, non-trivial spec-to-code traceability. |
| **Geethanjali Jayakumar Uma** | Kiro Specialist TAM, **AWS** | Enterprise AWS adoption, technical account management | Production plausibility, clean setup, real-world adoption path (`Potential Impact`). |
| **Sergio Rodriguez Inclan** | Sr. Cloud Architect & Kiro Ambassador, **Jalasoft** | Cloud architecture, distributed systems, Kiro workflows | Architectural soundness, cloud/API boundaries, clean separation of concerns. |
| **Asad Mohiuddin** | AI Executive & Kiro Ambassador, **Symmetry Group** | Applied AI systems, enterprise value delivery | Real AI/agent reasoning vs shallow prompt wrappers; measurable business/user value. |
| **Dustin Ellis** | Founder & Kiro Ambassador, **Rethrow** | Startup product execution, Kiro community building | Problem-solution sharpness, shipping speed, whether real users would actually use it. |
| **Vivek Velso** | CTO & AWS Hero, **Genari AI / Waltsoft Inc.** | AWS architecture, AI engineering, production reliability | End-to-end live execution, reliability, zero fake demos (`G4`). |
| **Jason Andersen** | VP & Principal Analyst (App Dev & Platforms), **Moor Insights & Strategy** | Developer platforms, market differentiation, SDLC tooling | Category framing: why this stands out from 80% of generic AI hackathon submissions (`Innovation/Idea`). |
| **Sameer Ali** | Creator, **coding.kitty** | Developer education, creative coding, presentation clarity | Clarity of the `<3 min` demo hook, developer ergonomics, memorability. |

**Panel Synthesis (`INFERENCE`):** This is NOT a toy-hackathon panel. It combines **Kiro's own PM, UX Lead, and SDE** (who immediately spot fake `.kiro/` artifacts and weak UX) with **AWS Heroes, Kiro Ambassadors, and a Principal App-Dev Analyst** (who immediately spot enterprise-theater wrappers and reward real problem-solving).

---

## 3. Verified Past Winners Deconstruction (Kiroween 2025 & Code with Kiro)

*Note: All entries below are from `metadata/write-up` via Devpost, GitHub, AWS Builder Center, and creator blogs (accessed `2026-11-25`). None were `watched` as video.*

### 3.1 Past-Winner Deconstruction Table (`FACT` + `INFERENCE` on "Why It Won")

| Project (Author) | Event & Award | Verified Tech Stack & Kiro Usage (`FACT`, `metadata/write-up`) | Core One-Sentence Insight (`INFERENCE`) | How It Avoided Clichés & First-20s Proof (`INFERENCE`) |
|---|---|---|---|---|
| **Kiro InteractionKit** (Harpita Pandian) — [Devpost](https://devpost.com/software/interactionkit), [GitHub](https://github.com/Harpita-P/Kiro-InteractionKit) | **Kiroween 2025 Grand Prize ($30,000)** | **Stack:** Python, MediaPipe, OpenCV, Pygame, PyAutoGUI.<br>**Kiro:** Specs + **3 `.kiro/hooks/`** that auto-wire newly requested gestures into controllers/tracking loops/tests + `.kiro/steering/` + Context7 MCP in `.kiro/settings`. | Turn painful MediaPipe CV boilerplate into a Kiro-extensible gesture-control skeleton—and prove the skeleton works by shipping **two** real apps (`Math-O-Lantern` + `Holo-Board`) + hardware `CV-Test-*.py` checks. | Avoided empty "starter template" boilerplate by proving 2 divergent working apps in webcam demos (air-drawing lightboard + pumpkin slicing) where gestures register immediately in seconds. |
| **Faxi** (Robert Gordon Willson) — [Devpost](https://devpost.com/software/faxi) | **Kiroween 2025 Best Resurrection** | **Stack:** Physical fax PDF ingestion + AI handwriting/agent backend bridging fax to 2-way email, bookings, and online orders.<br>**Kiro:** Spec-driven development & agentic workflows. | Resurrect a *dead physical communication medium* (fax machine) to serve offline seniors locked out of modern digital services—zero apps or smartphones required for the user. | Rejected the "Python 2->3 / COBOL code converter" cliché; anchored Resurrection in human accessibility with an unforgettable physical-to-digital loop. |
| **UnitSet** (Adithya Vardhan) — [Devpost](https://devpost.com/software/unitset) | **Kiroween 2025 2nd Overall ($20,000) / Best Frankenstein** | **Stack:** Infinite spatial canvas + AI code generation + live execution sandboxes.<br>**Kiro:** Spec-driven environment. | Stitch genuinely incompatible UX paradigms (freeform spatial canvas + structured code + live sandbox runtime) into one "Frankenstein of UI creation." | Avoided "two random APIs glued to a chat box" by making the visual-canvas-to-live-sandbox synthesis immediately interactive. |
| **SpookBnB — When Dark Mode Gets Truly Dark** (Abel Alexandre Mendez Mendoza) — [Devpost](https://devpost.com/software/spookbnb) | **Kiroween 2025 3rd Overall ($10,000) / Costume Contest** | **Stack:** Web app with deceptive vacation-rental UI flipping on dark-mode toggle into a flashlight-guided escape room.<br>**Kiro:** Spec-driven UI & interaction design. | Transform a mundane dark-mode toggle into an unexpected, atmospheric horror puzzle experience. | Avoided static dark-mode CSS reskins; delivered an unforgettable 5-second interactive visual surprise. |
| **Impulse Kit** (Sonya P.) — [Devpost](https://devpost.com/software/impulse-kit) | **Kiroween 2025 Best Skeleton Crew** (+ Most Creative) | **Stack:** Neuroscience Go/No-Go reflex engine (Rust/Leptos) powering 3 distinct apps: Sugar Habit Breaker, Language Gender Reflex Trainer, Trading Pattern Instincts.<br>**Kiro:** Core skeleton spec + steering + MCP. | Build one rigorous cognitive Go/No-Go engine and prove Skeleton Crew versatility across 3 genuinely different behavioral domains. | Avoided generic SaaS auth/CRUD boilerplate by shipping playable reflex trainers that anyone can test in 10 seconds. |
| **Kiroween Invitation** (jogilsang) — [GitHub](https://github.com/jogilsang/kiroween-invitation) *(Corrected `2026-11-26`: Active Kiroween 2026 Costume Contest competitor created `2026-11-08`, not 2025 winner)* | **Kiroween 2026 Rival Reference** | **Stack:** Serverless AWS S3/CloudFront web app, glowing custom SVG animations (Kiro ghost + pumpkin), shareable URLs, calendar export; 312+ tests + 48 `.kiro/` files.<br>**Kiro:** Specs, steering, hooks, Crew agents. | Combine zero-friction Halloween delight (no login, deterministic SVG invite) with real browser/property verification. | Shows the 2026 Costume Contest polish bar already live in November 2026. |
| **Splat-n-Treat - WorldNotes** (Yosun Chang) | **Kiroween 2025 Best Startup Project** | **Stack:** Client-side AWS (S3 + Cognito), SparkJS, Three.js, React, `.spz` Gaussian splats.<br>**Kiro:** Architecture refactoring (editor/viewer split), cloud debugging, monorepo structure. | Be "Notion for neural 3D Gaussian splats"—shareable permalinks with geomarkers and 3D assets directly in the browser. | Avoided thin Three.js toy scenes by solving persistence, shareability, and clean editor/viewer separation. |
| **Upload Drive-In** (John F. Morton) — [Devpost](https://devpost.com/software/upload-drive-in), [Blog](https://johnfmorton.com) | **Code with Kiro 1st Place ($30,000)** (~10,000 entrants) | **Stack:** Self-hosted Laravel/PHP, OAuth 2.0, Google Drive API, AWS S3, JS, DDEV, Laravel Forge.<br>**Kiro:** Specs, steering docs, hooks for OAuth/storage abstraction/queues. | Solve a boring, universal business headache—letting non-technical clients drop any-size files straight into the org's Google Drive/S3 without accounts. | Rejected "yet another AI chat app"; used Kiro to ship a production-ready, real-world utility with zero AI fluff in the end-user product. |
| **Denarii** (Mateo Cocco) — [Devpost](https://devpost.com/software/denarii) | **Code with Kiro 2nd Place** | **Stack:** Weighted Decision Matrix (WDM) + Multi-Criteria Decision Analysis (MCDA) + voice/text AI advisors.<br>**Kiro:** Specs + custom hooks auto-updating tests/docs when decision-model files change. | Ground an AI financial purchase advisor in transparent MCDA/WDM math rather than opaque LLM opinion. | Combined deterministic quantitative scoring with voice/chat interaction and live Kiro hooks tied to domain model changes. |
| **CleanClik** (manu _) | **Code with Kiro 3rd Place** | **Stack:** Camera vision waste sorting + gamified points/leaderboards/eco-badges.<br>**Kiro:** Spec-driven build. | Turn mundane recycling classification into a fast camera-first game loop. | Immediate visual webcam recognition + instant feedback loop. |

*(Additional notable Kiroween 2025 category/gallery projects verified via Devpost summaries: **BlueKai** — BlueSky client on KaiOS feature phones; **Splice** — OpenAPI spec to live mock server + SDKs in seconds; **RumorNet** — 100+ language misinformation/bot analysis.)*

### 3.2 What Actually Separates a $30k / Category Winner from Toy Entries (`INFERENCE`)

1. **Non-Obvious Domain Anchor (Zero "Meta-Wrapper" Syndrome):** Neither *Upload Drive-In* ($30k), *InteractionKit* ($30k), *Faxi*, nor *Impulse Kit* is "an AI chatbot explaining code." Winners pick concrete, memorable human/developer friction (seniors using fax machines, clients failing to upload huge files, devs struggling with MediaPipe boilerplate) and solve it cleanly.
2. **Load-Bearing `.kiro/` Automation (Not Decorative Files):** Top winners (*InteractionKit*, *Denarii*, *Kiroween Invitation*) show `.kiro/specs/`, `.kiro/steering/`, `.kiro/hooks/`, and MCP doing real engineering work—auto-wiring new gestures, syncing tests when model schemas change, or catching browser bugs via Kiro Crew—rather than pretending `.kiro/` runs at runtime inside a web dashboard.
3. **Proof by Multiple Real Instances or Live Hardware/IO:** *InteractionKit* ships 2 apps + 3 CV tests; *Impulse Kit* ships 3 cognitive trainers; *Faxi* handles real fax PDFs; *Upload Drive-In* writes to real Google Drive / S3. Toy entries show 1 hardcoded example.
4. **First-20s Visual & Tactile Polish (`Design 20%` + `Presentation 20%`):** Every winner gives the judge an unmistakable visual/interactive moment within 20 seconds (air-drawing webcam overlay, glowing SVG invite, handwritten fax turning into an online order, drag-and-drop into Google Drive).

---

## 4. Honest G3 / G4 Audit of Existing `workspace/hackathons/kiroween/necrocode/` Scaffold

We directly inspected all files in `<prior-audit-dir>/necrocode/` and executed both `parity_engine/differential_runner.py` and `mcp/ast_server.py --test` on `2026-11-25`.

**Verdict: `NO-GO (FAILS G3, G4, and likely G2/Kiro-schema checks)` as currently drafted.**

### 4.1 Exact G4 Failures (Simulated Core / Fake Execution) — `FACT`

| File & Lines | Observed Defect | Why It Fails `G4` (and `Presentation` Credibility) |
|---|---|---|
| `necrocode/modern_target/` | **Directory does not exist.** | `README.md`, `how.txt`, and `.kiro/specs/resurrection/tasks.md` claim a FastAPI microservice in `modern_target/`, but zero target files exist. |
| `necrocode/ui/index.html` (`L131–147`) | `executeSettlement()` computes `Math.floor(amount * rates[tier])` directly in client-side JS and appends a hardcoded string: ``⚡ [API Response :8080] ... \| Latency: 2.1ms``. **There is no `fetch()` call to `:8080` at all.** | Pure UI theater: clicking `"Summon Settlement (Test Live API)"` works even with no backend running and fabricates a `:8080` API response and `2.1ms` latency. |
| `necrocode/ui/index.html` (`L117–126`) | Static HTML hardcodes `50 / 50 Tests PASSED (100% Parity)` and `✓ [Hook Event] PostFileSave triggered parity-verifier.json`. | Hardcoded telemetry console; never reflects real test execution or real hook output. |
| `necrocode/parity_engine/differential_runner.py` (`L28–36, L83–85`) | When `from modern_target.engine import ModernBillingEngine` fails (`No module named 'modern_target.engine'`), it enters `else: # Baseline simulation pass` and executes `passed += 1` for all 50 vectors, printing `📊 RESULTS: 50/50 Tests PASSED (100.0% Parity)` and exiting `0`. | **Observed run (`2026-11-25`):** `python parity_engine/differential_runner.py` printed `⚠️ Modern target not yet built` AND simultaneously reported `50/50 Tests PASSED (100.0% Parity)` with `EXIT:0`. An automated check that passes 100% when the system under test is missing is a textbook `G4` false-pass defect. |
| `necrocode/legacy_source/billing_processor_2011.py` (`L1–50`) | Header claims `"DEPRECATED: Written for Python 2.7. DO NOT RUN IN PYTHON 3 ENVIRONMENTS."`, yet `L17–30` include Python 3 `try/except ImportError` compatibility shims (`_MD5Shim`, `urllib.request as urllib2`) and `L49` uses `//` floor division. `how.txt` (`L44`) tells the user to film an `ImportError: No module named 'md5'` that this file does not actually raise under Python 3! | Fabricated "dead code" premise: the legacy artifact already runs in Python 3 via shims, contradicting the demo script's opening error beat. |
| `necrocode/mcp/ast_server.py` (`L65–70, L75–101`) | `inspect_ast()` falls back to a hardcoded `LegacyBillingEngine` stub if `ast.parse()` fails, and `extract_invariants()` returns a completely hardcoded dictionary (`100/65/25` bps, FastAPI port `8080` endpoints) with zero analysis of any source file. | Hardcoded domain table disguised as a generic AST/invariant MCP server. |

### 4.2 Exact G3 & Kiro-Implementation Failures — `FACT` / `INFERENCE`

- **G3 Fail (Cliché #1 — Toy Single-File Translator):** Translating a synthetic 88-line Python script with 3 fee percentages (`100/65/25` bps) into a 3-file FastAPI wrapper is the #1 obvious cliché in the *Resurrection* track. Compared against **Faxi** (real physical fax -> AI agent digital bridge for seniors) or **InteractionKit** (real MediaPipe CV + 2 working apps), judges—especially Kiro's own PM/SDE/UX leads—will immediately recognize `billing_processor_2011.py` as a toy benchmark rather than a real legacy resurrection problem.
- **Kiro Schema Risk (Flagged for `@kiro-sponsor-tech`):**
  - `.kiro/hooks/parity-verifier.json` (`L4`) uses `"event": "PostFileSave"`, which looks like a non-Kiro/Claude-style hook event name rather than Kiro IDE's documented hook trigger schema; `.kiro/specs/resurrection/tasks.md` (`L5–20`) leaves all 8 checkboxes `[ ]`; and `mcp.json` sits at `necrocode/mcp.json` rather than `.kiro/settings/mcp.json`.
- **Cross-Cutting Gap vs 2026 Rubric (`INFERENCE`):** Even if `modern_target/` were implemented, `necrocode/` scores poorly on **Potential Impact (20%)** (no real user needs a 3-tier integer fee calculator resurrected), **Innovation/Idea (20%)** (standard LLM code translation), and **Design (20%)** (single dark-mode static HTML card with fake console logs).

---

## 5. Winning vs. Losing Anti-Patterns (`INFERENCE` from Winners + Scaffold Audit)

| Dimension | Losing Pattern (80% of Entries) | Winning Pattern ($5k–$30k Winners) |
|---|---|---|
| **Core Premise** | Generic "AI translates legacy code" or "AI chatbot in Halloween theme." | Concrete, surprising real-world or developer-workflow wedge (*Faxi* for offline seniors, *Upload Drive-In* for frictionless client uploads, *InteractionKit* for CV games). |
| **Kiro Usage** | Empty or post-hoc `.kiro/` folder; fake hook event names; Kiro not actually load-bearing. | Deep, verifiable `.kiro/` spec -> steering -> hook -> MCP loop where Kiro actively generates, verifies, or wires domain components (*InteractionKit*'s 3 gesture hooks, *Denarii*'s model-sync hooks). |
| **Execution Proof** | Hardcoded JS math, dry-run test scripts returning 100%, mocked APIs. | 100% live execution against real IO (webcam, S3/Drive, real AST/runtime/compiler, real browser tests) with zero fake pass modes. |
| **Scope & Versatility** | 1 toy happy-path example (e.g., 1 synthetic 88-line billing script). | Multiple real artifacts/apps/domains proving the architecture generalizes (*InteractionKit*: 2 apps; *Impulse Kit*: 3 trainers). |
| **UI & Demo** | Static Tailwind card pretending to hit `:8080`, or terminal wall-of-text. | Immediate first-20s visual/interactive transformation + coherent, intentional product UX (`Design 20%` + `Presentation 20%`). |

---

## 6. Rubric-to-Proof Map & Demo Timing Implications

For whichever Kiroween track and concept Stage 2 selects (e.g., a radically upgraded Resurrection/Frankenstein/Skeleton Crew concept or a clean pivot away from toy `necrocode/`), every 2026 rubric pillar requires an explicit proof artifact and demo beat:

| 2026 Rubric Criterion (Weight) | Required Product Proof Artifact | Required `< 3 min` Demo Video Beat |
|---|---|---|
| **1. Potential Impact (20%)** | Real target user, real broken workaround, real input data/artifact (not self-authored toy inputs), and verifiable output someone would use Monday morning. | **0:00–0:25:** Show the real painful failure/friction immediately in live reality (never a staged fake error). |
| **2. Technological Implementation (20%)** | Valid `.kiro/specs/` (`requirements.md`, `design.md`, `tasks.md`), `.kiro/steering/`, valid `.kiro/hooks/*.json`, and live MCP/Powers usage at repo root, with Git commit history / build artifacts matching the spec. | **0:45–1:30:** Show Kiro actually executing a spec/hook/MCP workflow live (e.g., modifying spec/input triggers a real Kiro hook or MCP tool that mutates real code/tests). |
| **3. Design (20%)** | Cohesive, responsive, intentional UI (zero fake console logs, real backend telemetry, clear error states, accessible contrast, and thematic craft if entering Costume Contest/Kiroween). | **1:30–2:15:** Live end-to-end interaction in the real UI—no mocked `fetch`, real latency, real failure/edge-case handling. |
| **4. Innovation / Idea (20%)** | Clear 1-sentence contrarian wedge separating the project from the Top-3 Kiroween clichés, backed by 2+ real workloads/domains/modes. | **0:25–0:45 & 2:15–2:35:** Demonstrate the non-obvious twist or second real workload proving it is not a single-script trick. |
| **5. Presentation (20%)** | Tight `< 180s` (target `150–165s`) narrated screen recording: Hook in first `20s`, live end-to-end transformation by `120s`, clear "who/why/impact" closer, public GitHub + OSI license + README boot steps. | **2:35–2:50:** Crisp before/after summary + clean repo/license proof. |

### Demo Timing Guardrails (`INFERENCE`)
- **First 20 Seconds:** Judges decide whether to lean in within 20s. Do NOT spend 0:00–0:30 reading slides or showing a static architecture diagram; open directly on a **real failing/painful input transforming live**.
- **By 120 Seconds:** The end-to-end core loop + Kiro spec/hook/MCP proof + real UI result must all be complete, leaving 30–45s for a second real test case/edge case and punchy closing.

---

## Sources & Verification Log (Accessed `2026-11-25`)

- Official Kiroween Devpost Hub & Rules (`2026` 5-pillar 20% rubric, judges, prizes, requirements): `https://kiroween.devpost.com/` (`search_web` indexed summaries; direct `urllib` returned HTTP `403`).
- Kiro Official Site: `https://kiro.dev/` (`search_web` indexed summaries).
- *Kiro InteractionKit* (Kiroween 2025 Grand Prize): `https://devpost.com/software/interactionkit` and `https://github.com/Harpita-P/Kiro-InteractionKit` (README fetched directly via `raw.githubusercontent.com`).
- *Faxi* (Kiroween 2025 Best Resurrection): `https://devpost.com/software/faxi` (`search_web`).
- *UnitSet* (Kiroween 2025 Best Frankenstein): `https://devpost.com/software/unitset` (`search_web`).
- *Impulse Kit* (Kiroween 2025 Best Skeleton Crew): `https://devpost.com/software/impulse-kit` (`search_web`).
- *Upload Drive-In* (Code with Kiro 1st Place): `https://devpost.com/software/upload-drive-in` and `https://johnfmorton.com` (`search_web`).
- *Denarii* (Code with Kiro 2nd Place): `https://devpost.com/software/denarii` (`search_web`).
- Local files inspected directly: `docs/quality-model.md`, `.agents/agents/judging-panel-analyst.md`, `workspace/hackathons/kiroween/intake.yaml`, and all files under `workspace/hackathons/kiroween/necrocode/`.
