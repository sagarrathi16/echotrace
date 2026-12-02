# Kiroween 2026 Compliance Checklist — EchoTrace (`C7`)

- **Project:** **EchoTrace** (`C7`)
- **Target Workspace:** Standalone `echotrace/`
- **Canonical Event Portal:** `https://kiroween2026.devpost.com/` *(do not use historical 2025 `kiroween.devpost.com`)*
- **Target Tracks:** **Frankenstein ($5,000)** *(+ Overall Top-3 $10,000–$30,000)* + **Best Kiro Crew App ($1,000)** + **Best Demo Bonus ($1,000)** + **Blog Post (2,000 Kiro credits)** + **Social Blitz (3-mo Kiro Pro+)**
- **Audit Basis:** `research/event-and-rules.md`, `research/sponsor-technology.md`, `product/PRD.md` (`AC-001`–`AC-016`)

---

## 1. Critical Deadlines & Eligibility Gates

| Milestone / Gate | Pacific Time (Authoritative) | IST Equivalent (`UTC+5:30`) | Mandatory Rule & Verification |
|---|---|---|---|
| **Submission Window Open** | Fri Oct 30, 2026, 9:00 AM PDT | Fri Oct 30, 2026, 9:30 PM IST | All EchoTrace code and git history must originate on or after this timestamp (`§3`/`§4`). |
| **4,000 Kiro Credit Request Form** | **Tue Dec 1, 2026, 12:00 PM PST** *(Closed)* | **Wed Dec 2, 2026, 1:30 AM IST** | Form cutoff passed; operate cleanly with Free/low-cost Kiro models (`0.05x–1.3x`) & `0`-credit command hooks. |
| **Credit Code Redemption Cutoff** | **Fri Dec 4, 2026** | **Sat Dec 5, 2026** | Unredeemed Kiroween credit codes expire by Dec 4; **redeemed credits expire Thu Dec 31, 2026, 11:59 PM PST** (`Fri Jan 1, 2027, 1:29 PM IST`). |
| **Submission Close (Hard Cutoff)** | **Fri Dec 4, 2026, 2:00 PM PST** | **Sat Dec 5, 2026, 3:30 AM IST** | **Zero late extensions.** **Zero post-deadline edits** to repo, Devpost form, or live app after close (only Sponsor-authorized IP/PII remediation keeping the build substantively identical). |
| **Free Live Public URL Uptime** | **Dec 4, 2026 – Fri Jan 29, 2027** | **Dec 5, 2026 – Jan 29/30, 2027** | Continuous **unauthenticated HTTP `200` HTTPS access** at `$0/mo` through end of Judging Period (Dec 16, 2026 – Jan 29, 2027; winners announced ~Feb 3, 2027). |

### Entrant & Territory Eligibility Checklist
- [ ] **Team Size & Age:** Entrant is age of majority; team size is **1–3 members** (`intake.yaml`: solo builder `1`) with designated Representative.
- [ ] **Geographic Eligibility:** Entrant does **NOT** reside in any excluded territory (Argentina, Belarus, Brazil, Crimea, Cuba, Donetsk People's Republic, Iran, Italy, North Korea/DPRK, Luhansk People's Republic, Philippines, Quebec, Russia, Syria, UAE). *(India is eligible.)*
- [ ] **Conflict & Model Compliance:** Not an AWS or Devpost employee/affiliate; complies with Kiro regional AI model terms; Devpost IP/publicity terms (`§7`) accepted.

---

## 2. Provenance & Clean `echotrace/` Purge (`necrocode/` Exclusion)

EchoTrace MUST ship from standalone **`echotrace/` and a brand-new public GitHub repository** created inside **Oct 30 – Dec 4, 2026**.

- [ ] **Fresh Public GitHub Repo:** Repository created inside **Oct 30, 2026 – Dec 4, 2026**; initial commit contains zero pre-Oct-30 code and zero third-party starter bloat.
- [ ] **Standalone Directory Purity:** Zero parent orchestrator paths (`workspace/hackathons/...`) and zero undisclosed pre-existing private templates.
- [ ] **Third-Party Disclosure:** Any external npm/Pyodide open-source libraries are declared in `package.json` / `README.md` / Devpost form; zero undisclosed pre-existing private templates.
- [ ] **Hard `necrocode/` Purge Verification (Must Return 0 Matches):**
  - Zero files named `billing_processor_2011.py`, `differential_runner.py`, `ast_server.py`, or `parity-verifier.json`.
  - Zero repo-root `mcp.json` (`echotrace/mcp.json` must NOT exist; only `.kiro/settings/mcp.json` and `.kiro/powers/echotrace/mcp.json`).
  - Zero occurrences of strings/symbols: `billing_processor_2011`, `differential_runner`, `ast_server`, `ModernBillingEngine`, `parity-verifier`, `necrocode`, `passed += 1`, or Python 2 shims (`from __future__ import print_function`, `raw_input`, `xrange`, `urllib2`, `basestring`).

---

## 3. Exact Repo Artifacts & Validated Kiro v1 Schemas

Every item below is a hard requirement on the **default branch** of the public EchoTrace GitHub repository:

### 3.1 Root Repository Deliverables
- [ ] **Root OSI License (`LICENSE` + GitHub About Badge):** Top-level `MIT` `LICENSE` file committed at repository root AND verify GitHub's repository **About** sidebar visibly displays `MIT license`.
- [ ] **Root `README.md`:**
  - Documents **1-command clean-room boot & verification**: `npm ci && npm test && npm run verify:kiro -- --offline-fallback && npm run build`.
  - Documents **Kiro IDE Trusted Workspace setup**: explicitly instructs judges/developers to trust the workspace when opening in Kiro IDE so `autoApprove` in `.kiro/settings/mcp.json` operates without manual per-call prompts.
  - Documents cross-platform hook behavior (`node scripts/verify-kiro.mjs` works on Windows `execute_pwsh` and macOS/Linux `execute_bash`) and clarifies that `PostFileSave` fires on Kiro agent edits while `npm run verify:kiro` enforces the same gate on manual human edits and CI.
- [ ] **Root `/.kiro/` Tracked & Never `.gitignore`d:**
  - `/.kiro/` is committed at repo root on the default branch.
  - `.gitignore` does **NOT** match `.kiro` or any subpath (`git check-ignore .kiro` MUST exit **`1`**).

### 3.2 Kiro v1 Hooks (`.kiro/hooks/trace-a11y-gate.json`)
- [ ] **Top-level Schema:** Valid JSON with `"version": "v1"` and `"hooks": [...]` array (never legacy `0.x` `.kiro.hook` `when`/`then`, never invented `"event"` or `"filter": {"fileMatch": ...}`).
- [ ] **PascalCase Triggers & Zero-Credit Command Actions:** Every hook uses `"action": {"type": "command", "command": "node scripts/verify-kiro.mjs ..."}` (**`0` Kiro credits**, cross-platform Node script):
  1. **`SessionStart`:** `"trigger": "SessionStart"`, `"action": {"type": "command", "command": "node scripts/verify-kiro.mjs --session-start"}` — exits `0` adding workspace limits/skills/deadline context to STDOUT.
  2. **`PostFileSave`:** `"trigger": "PostFileSave"`, `"matcher": "^(apps|packages)/.*\\.(ts|tsx|py)$"`, `"enabled": true`, `"timeout": 60`, `"action": {"type": "command", "command": "node scripts/verify-kiro.mjs --changed"}`.
  3. **`PreTaskExec`:** `"trigger": "PreTaskExec"`, `"enabled": true`, `"action": {"type": "command", "command": "node scripts/verify-kiro.mjs --pre-task"}` — MUST exit **`2`** on ARIA, circuit-breaker, or PBT failure to block spec task execution.
  4. **`Stop`:** `"trigger": "Stop"`, `"enabled": true`, `"action": {"type": "command", "command": "node scripts/verify-kiro.mjs --stop-gate"}` — MUST exit **`0`** emitting `{"decision":"block","reason":"..."}` on STDOUT if ARIA/PBT/circuit-breaker invariants fail (`hooks/types.md`).

### 3.3 Workspace MCP (`.kiro/settings/mcp.json`)
- [ ] **Exact Path:** Located strictly at **`.kiro/settings/mcp.json`** (NEVER repo-root `mcp.json`).
- [ ] **Valid `mcpServers` Entry:** Registers `"trace-sonifier"` as a local `stdio` server (`command: "node"`, `args: ["packages/mcp/dist/index.js"]`, `"disabled": false`, explicit `"autoApprove": ["inspect_trace", "sonify_hotspots", "check_aria_invariants", "compare_traces", "export_bugfix_spec"]`).
- [ ] **JSON-RPC 2.0 Stdio Compliance:**
  - `initialize` returns `protocolVersion`, `capabilities`, and `serverInfo` (never empty `{}`).
  - Notifications lacking `"id"` (specifically `notifications/initialized`) emit **0 stdout bytes** (never `{"id": null, ...}`).
  - `tools/list` returns valid JSON Schemas with explicit `"properties"` on `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, `compare_traces`, and `export_bugfix_spec` backed by `@echotrace/core`.

### 3.4 Kiro Power (`.kiro/powers/echotrace/`)
- [ ] **`.kiro/powers/echotrace/plugin.json`:** Declares `"$schema": "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json"`, `"name": "echotrace"`, semver `"version"`, `"description"`, `"author"`, and `"keywords": ["trace", "profiler", "sonification", "webaudio", "treegrid", "aria"]`.
- [ ] **`.kiro/powers/echotrace/mcp.json`:** Declares `"$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json"` and valid `"mcpServers"` configuration for `trace-sonifier`.
- [ ] **`.kiro/powers/echotrace/skills/echotrace/SKILL.md`:** Valid Agent Skills (`agentskills.io`) markdown documenting `inspect_trace`, `sonify_hotspots`, `check_aria_invariants`, and mono-safe WebAudio/ARIA rules.

### 3.5 EARS Specs & Steering (`.kiro/specs/echotrace/` & `.kiro/steering/`)
- [ ] **`.kiro/specs/echotrace/requirements.md`:** Uses formal **EARS syntax** (`WHEN [condition/event] THE SYSTEM SHALL [expected behavior]`) covering bounded termination (`maxSteps <= 5000`, `timeoutMs <= 2500`, `TraceLimitExceeded`), monotonic pitch-to-depth mapping, zero overlapping speech collisions, and `role="treegrid"` structural invariants so Kiro IDE **Analyze Requirements** and **Correctness (PBT)** extract formal properties.
- [ ] **`.kiro/specs/echotrace/design.md`:** Maps EARS requirements to exact TypeScript interfaces, WebAudio/ARIA contracts, and PBT property definitions.
- [ ] **`.kiro/specs/echotrace/tasks.md`:** Dependency-ordered execution waves linking tasks to EARS requirement IDs and PBT/verification commands.
- [ ] **`.kiro/steering/{product,tech,structure,aria-audio-rules}.md`:**
  - Every file has YAML frontmatter delimiter `---` strictly on **Line 1** (zero leading blank lines).
  - `product.md`, `tech.md`, `structure.md` specify `inclusion: always`.
  - `aria-audio-rules.md` specifies `inclusion: fileMatch` with `fileMatchPattern: ["apps/web/src/**/*", "packages/core/src/**/*"]`.

### 3.6 Kiro Crew App (`app.json`, `agents/*.json`, `.kiro/agents/*.json`, `AGENTS.md`, `.kiro/skills/`)
- [ ] **Root `AGENTS.md` + `.kiro/skills/echotrace-{profiler,sonar,a11y}/SKILL.md`:** Auto-loaded working agreement + 3 slash-invokable workspace skills.
- [ ] **Root `app.json`:** Valid Kiro Crew manifest with `"name": "echotrace"`, `"version": "1.0.0"`, `"displayName"`, `"author"`, `"description"`, `"highlights"`, `"skills"`, `"mcpServers"` (`trace-sonifier`), and `"agents"`.
- [ ] **Synchronized Custom Agent Definitions (`agents/*.json` & `.kiro/agents/*.json`):**
  - `trace-profiler.json`, `audio-composer.json`, `aria-navigator.json` exist identically in BOTH `agents/` and `.kiro/agents/`.
- [ ] **Complete CLI V3 / IDE Agent Fields:** Every agent declares `"includeMcpJson": true`, V3 `"permissions.rules"`, `"file://.kiro/steering/**/*.md"`, AND `"skill://.kiro/skills/*/SKILL.md"` in `"resources"`.

---

## 4. Track & Stackable Bonus Matrix

Under Official Rules `§8`, an eligible project may win **1 Overall Prize OR 1 Category Prize AND any number of Bonus Prizes**.

| Prize / Bonus | Award | Target Status | Mandatory Devpost / Execution Proof |
|---|---|---|---|
| **Overall 1st / 2nd / 3rd** | **$30,000 / $20,000 / $10,000** | Eligible (Automatic via Main Track) | Highest overall 5-pillar scores across Usefulness/Potential Impact, Tech Implementation, Design, Innovation, Presentation. |
| **Frankenstein** *(Primary Category)* | **$5,000** | **PRIMARY TARGET** | Stitches 3 disparate domains—AST/Pyodide execution tracing, mono-safe WebAudio sonification, and semantic ARIA `treegrid`—into one app. |
| **Best Kiro Crew App** | **$1,000** | **BONUS TARGET** | Top 50 eligible submission with public GitHub repo containing `app.json`, `agents/*.json` (with `"resources"`), Power/skills, and `trace-sonifier` MCP. |
| **Best Demo Bonus** | **$1,000** | **BONUS TARGET** | Top **Presentation** score + top **10%** overall score; requires `2:35` (`<= 3:00`) mono-verified video with `<20s` live trace hook. |
| **Blog Post Bonus** *(top 100)* | **2,000 Kiro credits** | **BONUS TARGET** | Public blog post on a third-party platform (e.g., DEV.to / Hashnode / Medium) published **Oct 30 – Dec 4, 2026**, explicitly containing **`Kiroween Hackathon 2026`**, URL pasted in Devpost form. |
| **Social Blitz Bonus** *(5 winners)* | **3-month Kiro Pro+** | **BONUS TARGET** | Public post on X, LinkedIn, Instagram, or TikTok posted **Oct 30 – Dec 4, 2026**, where **`#KiroweenHackathon26` is the literal first characters before any other text**, sharing favorite Kiro feature & impact, URL pasted in Devpost form. |
| **Best Startup Project** | **$10,000** | *Conditional / Gated* | **DO NOT CHECK** unless entrant provides verifiable founder LinkedIn profile AND active startup website on the Devpost form. |
| **Best Student Project** *(4 winners)* | **$1,500 + 1-yr Kiro Pro Max** | *Conditional / Gated (Likely Ineligible)* | **DO NOT CHECK** unless **ALL** team members are currently enrolled students with student email, school name, year/degree, and LinkedIn submitted. |
| **Best Ghost of Kiroween Past** | **$2,000** | *Conditional / Gated (Likely Ineligible)* | **DO NOT CHECK** unless Devpost verifies entrant participated in **Kiroween 2025** (and EchoTrace itself remains 100% new for 2026). |

---

## 5. Hosting, Mono Video & Security Verification Script (`Pre-Submit Checks`)

### 5.1 Hosting & Video Sign-Off Gates
- [ ] **Static `$0/mo` Deployment:** Hosted on **Cloudflare Pages** or **Vercel** as **`1` static Vite + React + TypeScript + Web Workers SPA runtime unit**, **`0` backend servers**, and **`0` external API keys**, serving unauthenticated HTTPS (`HTTP 200`) through **Jan 29, 2027**.
- [ ] **Pyodide Offline/Restricted Network Resilience:** If Pyodide CDN/WASM fails to fetch, UI displays `Python Engine: Offline (JS/TS Tracer Active)` cleanly without hanging; JS/TS AST tracer runs in `< 100 ms` with zero network dependencies.
- [ ] **Demo Video (`<= 3:00`, Target `2:35`):**
  - Uploaded **Public** or **Unlisted** on **YouTube** or **Vimeo** (zero copyrighted music, zero third-party trademarks).
  - Opens directly on live JS/TS trace sonification + Visual Sonar inside `0:00–0:20` (no slow Pyodide spinner).
  - Exported and tested over **1-channel mono audio downmix** at 50% laptop speaker volume: depth pitch steps, N+1 sawtooth pulse bursts, and `TraceLimitExceeded` descending discordant chime are all clearly distinguishable in mono AND legible muted via Visual Sonar + Flame-Radar + `aria-live` caption transcript.

### 5.2 Automated `Pre-Submit Checks` Script

Run all checks below from standalone `echotrace/` prior to Devpost submission:

```bash
#!/usr/bin/env bash
set -euo pipefail

echo "=== 1. Provenance, .kiro/ Tracking & necrocode/ Purge ==="
test -f LICENSE
grep -qi "MIT License" LICENSE
test -f README.md
grep -q "verify:kiro" README.md
grep -qi "Trust" README.md

test -d .kiro
if git check-ignore -q .kiro; then
  echo "FAIL: .kiro is matched by .gitignore" && exit 1
fi
test -n "$(git ls-files .kiro/)" || { echo "FAIL: .kiro/ not committed to git"; exit 1; }
test ! -e mcp.json || { echo "FAIL: forbidden repo-root mcp.json present"; exit 1; }

if git grep -nE --untracked '(billing_processor_2011|differential_runner|ast_server|ModernBillingEngine|parity-verifier|necrocode|passed \+= 1|urllib2|raw_input|from __future__ import print_function)' -- . ':!.git' ':!docs/'; then
  echo "FAIL: legacy necrocode/ or Python 2 remnant detected" && exit 1
fi

echo "=== 2. Validated Kiro v1 Schemas, Frontmatter & Crew Manifests ==="
node -e '
const fs = require("node:fs");
const assert = require("node:assert/strict");

// 2a. Hooks v1 schema
const hooksDoc = JSON.parse(fs.readFileSync(".kiro/hooks/trace-a11y-gate.json", "utf8"));
assert.equal(hooksDoc.version, "v1");
assert.ok(Array.isArray(hooksDoc.hooks) && hooksDoc.hooks.length >= 4);
const triggers = new Set(hooksDoc.hooks.map(h => h.trigger));
for (const req of ["SessionStart", "PostFileSave", "PreTaskExec", "Stop"]) {
  assert.ok(triggers.has(req), `Missing PascalCase trigger: ${req}`);
}
for (const h of hooksDoc.hooks) {
  assert.equal(h.action?.type, "command", `Hook ${h.name} must be 0-credit command`);
  assert.equal(h.event, undefined, "Forbidden legacy key: event");
  assert.equal(h.filter, undefined, "Forbidden legacy key: filter");
}
const pfs = hooksDoc.hooks.find(h => h.trigger === "PostFileSave");
assert.equal(pfs.matcher, "^(apps|packages)/.*\\.(ts|tsx|py)$");

// 2b. Workspace MCP (.kiro/settings/mcp.json)
const wsMcp = JSON.parse(fs.readFileSync(".kiro/settings/mcp.json", "utf8"));
assert.ok(wsMcp.mcpServers?.["trace-sonifier"]?.command);

// 2c. Kiro Power (agent-plugins.org v1.0.0)
const plugin = JSON.parse(fs.readFileSync(".kiro/powers/echotrace/plugin.json", "utf8"));
assert.equal(plugin.$schema, "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json");
const pMcp = JSON.parse(fs.readFileSync(".kiro/powers/echotrace/mcp.json", "utf8"));
assert.equal(pMcp.$schema, "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json");
assert.ok(fs.existsSync(".kiro/powers/echotrace/skills/echotrace/SKILL.md"));

// 2d. Steering frontmatter line 1 & EARS specs
for (const s of ["product.md", "tech.md", "structure.md", "aria-audio-rules.md"]) {
  const txt = fs.readFileSync(`.kiro/steering/${s}`, "utf8");
  assert.ok(txt.startsWith("---\n") || txt.startsWith("---\r\n"), `${s} must start with --- on line 1`);
}
const reqMd = fs.readFileSync(".kiro/specs/echotrace/requirements.md", "utf8");
assert.match(reqMd, /WHEN .+ THE SYSTEM SHALL /);
assert.ok(fs.existsSync(".kiro/specs/echotrace/design.md"));
assert.ok(fs.existsSync(".kiro/specs/echotrace/tasks.md"));

// 2e. Root AGENTS.md, workspace skills, Kiro Crew app.json + synced agents
assert.ok(fs.existsSync("AGENTS.md"), "Missing root AGENTS.md");
for (const sk of ["echotrace-profiler", "echotrace-sonar", "echotrace-a11y"]) {
  assert.ok(fs.existsSync(`.kiro/skills/${sk}/SKILL.md`), `Missing skill: ${sk}`);
}
const app = JSON.parse(fs.readFileSync("app.json", "utf8"));
assert.equal(app.name, "echotrace");
for (const a of ["trace-profiler.json", "audio-composer.json", "aria-navigator.json"]) {
  const ag = JSON.parse(fs.readFileSync(`agents/${a}`, "utf8"));
  const kag = JSON.parse(fs.readFileSync(`.kiro/agents/${a}`, "utf8"));
  assert.equal(ag.includeMcpJson, true, `${a} missing includeMcpJson: true`);
  assert.ok(Array.isArray(ag.permissions?.rules), `${a} missing permissions.rules`);
  assert.ok(Array.isArray(ag.resources) && ag.resources.includes("file://.kiro/steering/**/*.md"), `${a} missing explicit steering resources`);
  assert.ok(ag.resources.includes("skill://.kiro/skills/*/SKILL.md"), `${a} missing skill:// resources`);
  assert.deepEqual(ag, kag, `.kiro/agents/${a} out of sync with agents/${a}`);
}
console.log("Kiro v1 schema & manifest checks passed.");
'

echo "=== 3. Worker Isolation & Security Hygiene Scan ==="
# eval() is forbidden everywhere in apps/web/src/.
if grep -rnE '(window\.eval\b|\beval[[:space:]]*\()' apps/web/src/; then
  echo "FAIL: forbidden eval() in apps/web/src/" && exit 1
fi
# new Function() is forbidden everywhere EXCEPT the sandboxed JS tracer Worker. That single call
# (apps/web/src/workers/js-tracer.worker.ts) is the sandbox itself: it runs inside a Web Worker whose
# fetch/XMLHttpRequest/WebSocket/EventSource/importScripts/navigator are removed, never on `window`
# (AGENTS.md invariant 1: zero eval()/new Function() on window). The same rule is enforced by
# apps/web/test/no-eval.test.ts and the AC-004 test in tests/e2e/acceptance.spec.ts.
if grep -rnE --exclude=js-tracer.worker.ts 'new Function[[:space:]]*\(' apps/web/src/; then
  echo "FAIL: forbidden new Function() outside workers/js-tracer.worker.ts" && exit 1
fi
test "$(grep -cE 'new Function[[:space:]]*\(' apps/web/src/workers/js-tracer.worker.ts)" = "1" \
  || { echo "FAIL: expected exactly 1 new Function() in workers/js-tracer.worker.ts"; exit 1; }
if git grep -nE --untracked '(AIza[0-9A-Za-z_-]{35}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{36})' -- . ':!.git'; then
  echo "FAIL: potential hardcoded secret detected" && exit 1
fi
test -z "$(git ls-files '*.env' '.env*')" || { echo "FAIL: .env file tracked in git"; exit 1; }

echo "=== 4. Clean-Room Unit, PBT, Hook Gate & Production Build ==="
npm ci
npm test
npm run verify:kiro -- --offline-fallback
npm run build

echo "=== 5. MCP JSON-RPC 2.0 Stdio Handshake (initialize + silent notification) ==="
node -e '
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const cp = spawn("node", ["packages/mcp/dist/index.js"], { stdio: ["pipe", "pipe", "pipe"] });
let out = "";
cp.stdout.on("data", d => { out += d.toString(); });
cp.stdin.write(JSON.stringify({
  jsonrpc: "2.0", id: 1, method: "initialize",
  params: { protocolVersion: "2024-11-05", capabilities: {}, clientInfo: { name: "audit", version: "1.0.0" } }
}) + "\n");
cp.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
cp.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }) + "\n");
setTimeout(() => {
  cp.kill();
  const lines = out.trim().split(/\r?\n/).map(l => JSON.parse(l));
  assert.equal(lines.length, 2, "notifications/initialized MUST emit 0 stdout bytes");
  assert.equal(lines[0].id, 1);
  assert.ok(lines[0].result.protocolVersion && lines[0].result.capabilities && lines[0].result.serverInfo);
  assert.equal(lines[1].id, 2);
  const names = lines[1].result.tools.map(t => t.name);
  for (const t of ["inspect_trace", "sonify_hotspots", "check_aria_invariants", "compare_traces", "export_bugfix_spec"]) {
    assert.ok(names.includes(t), `Missing MCP tool: ${t}`);
  }
  console.log("MCP stdio handshake & silence verified.");
}, 1000);
'

echo "=== 6. Playwright E2E: @axe-core/playwright (0 Violations), Keyboard Nav & Worker Sandbox ==="
npx playwright test --grep "axe|treegrid|keyboard|worker-isolation|circuit-breaker"

echo "=== 7. Live Unauthenticated HTTPS & Mono Demo Video Verification ==="
# Set LIVE_URL and DEMO_VIDEO_MP4 before final submit sign-off:
# curl -fsSIL "$LIVE_URL" | grep -E "^HTTP/.* 200"
# curl -fsSL "$LIVE_URL" | grep -qi "EchoTrace"
# ffmpeg -y -i "$DEMO_VIDEO_MP4" -ac 1 -af "volumedetect" -f null -
# ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$DEMO_VIDEO_MP4"  # Must be <= 180.0
echo "PRE-SUBMIT CHECKS COMPLETE."
```

### 5.3 Final Pre-Submit Sign-Off
- [ ] `Pre-Submit Checks` steps 1–6 pass cleanly with exit code `0` after the final commit (no post-check edits).
- [ ] Live deployed `$LIVE_URL` returns `HTTP 200` unauthenticated from a clean incognito browser and executes both JS/TS AST and Pyodide `sys.settrace` traces cleanly.
- [ ] Demo video duration verified `<= 180.0s` (`155s` / `2:35` target) and auditioned after `ffmpeg -ac 1` mono downmix.
- [ ] Devpost form on **`https://kiroween2026.devpost.com/`** submitted before **Fri Dec 4, 2026, 2:00 PM PST (`Sat Dec 5, 3:30 AM IST`)** with: public repo URL, live `$LIVE_URL`, video URL, **Frankenstein** category, **Best Kiro Crew App** + **Best Demo Bonus** + **Blog Post** URL + **Social Blitz** URL (`#KiroweenHackathon26` as first chars).
