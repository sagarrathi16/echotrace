# Research Brief — Sponsor Technology: Kiro (`kiro.dev`) & AWS Ecosystem

- **Event / Edition**: Kiroween Hackathon (2026 run; `https://kiroween2026.devpost.com/`)
- **Research Agent**: `kiro-sponsor-tech` (Stage 1 Sponsor Technology Analyst)
- **Generated**: `2026-11-25` (Access date for all cited URLs: `2026-11-25`)
- **Status**: Final (Stage 1 Research)
- **Confidence**: **High** for all Kiro IDE/CLI/Web/Crew schemas and pricing (fetched directly from `https://kiro.dev/docs/*.md` and `https://kiro.dev/pricing/` on `2026-11-25`); **High** on 2026 credit window cross-referenced with `#36` (`kiroween2026.devpost.com` returned HTTP `403` to direct Python fetch).

---

## 1. Executive Findings

1. **Kiro 1.0 / CLI V3 Unified Harness & Exact `.kiro/` Schemas (`FACT`)**: Kiro operates one unified agent harness across **Kiro IDE**, **Kiro CLI (V3)**, **Kiro Web** (`app.kiro.dev`), **Kiro Mobile**, and **Kiro Crew**. Every workspace configuration under `.kiro/` has strict, documented paths and schemas:
   - **Specs** (`.kiro/specs/<name>/`): `requirements.md` (or `bugfix.md`), `design.md`, and `tasks.md` with dependency-graph **wave execution** (waves run sequentially; tasks within a wave run concurrently) plus IDE-only **Property-Based Testing (PBT)** derived from EARS requirements.
   - **Steering** (`.kiro/steering/*.md` + `AGENTS.md`): Supports 4 YAML frontmatter inclusion modes (`always` [default], `fileMatch` via `fileMatchPattern`, `manual` via `#name` or `/name`, and `auto` via `name` + `description`), plus root/global/subdirectory `AGENTS.md` (always included; no inclusion modes).
   - **Hooks** (`.kiro/hooks/*.json`): Standalone JSON files require `"version": "v1"` and `"hooks": [...]` with **PascalCase** `"trigger"` keys (`PostFileSave`, `PostFileCreate`, `PostFileDelete`, `PreToolUse`, `PostToolUse`, `PermissionRequest`, `SessionStart`, `UserPromptSubmit`, `PreTaskExec`, `PostTaskExec`, `Stop`, `PreCompact`, `PostCompact`), regex/selector `"matcher"`, and `"action": {"type": "command"|"agent", ...}`. Command hooks consume **0 Kiro credits**.
   - **MCP** (`.kiro/settings/mcp.json`): Workspace MCP config MUST live at `.kiro/settings/mcp.json` (NOT repo root `mcp.json`), supporting `stdio` (`command`, `args`, `env`) and remote HTTP/SSE (`url`, `headers`, `oauth`) with automatic **Tool Search** (`tool_load` -> `tool_call`) in IDE 1.3+ and CLI V3.
   - **Powers** (`plugin.json` + `skills/` + `mcp.json`): Follows the open Agent Plugins specification (`agent-plugins.org`) to load skills and namespaced MCP servers dynamically on keyword activation, avoiding ~50,000+ token upfront context bloat.
2. **Critical Audit Finding — `necrocode/` Has Multiple `.kiro/` & MCP Schema Defects (`FACT`)**:
   - **BLOCKER #1**: `necrocode/.kiro/hooks/parity-verifier.json` uses an **invalid invented schema** (`"event": "PostFileSave"`, `"filter": {"fileMatch": ...}`, no `"version": "v1"`, no `"hooks": [...]` array). Kiro IDE 1.0+ and CLI V3 will fail to register or execute this hook.
   - **BLOCKER #2**: `necrocode/mcp.json` is placed at the **repository root** instead of `.kiro/settings/mcp.json` (or inside a Power package alongside `plugin.json`). Kiro does not load workspace MCP servers from repo-root `mcp.json`.
   - **BLOCKER #3**: `necrocode/mcp/ast_server.py` violates the JSON-RPC 2.0 / MCP stdio lifecycle (responds to notifications lacking `id`, returns empty `{}` on `initialize` instead of `protocolVersion`/`capabilities`/`serverInfo`, and hardcodes 2011 billing invariants instead of parsing the target AST).
   - **MAJOR #4**: `necrocode/.kiro/specs/resurrection/requirements.md` omits EARS notation (`WHEN ... THE SYSTEM SHALL ...`), preventing Kiro's `Analyze Requirements` and PBT `Correctness` workflows from extracting properties, and contradicts `design.md`/`tasks.md` (`service.py` vs `engine.py`).
3. **Why Kiro Primitives Are Load-Bearing (`INFERENCE`)**: A Kiroween winner cannot treat `.kiro/` as passive documentation. The winning pattern couples **EARS Specs + IDE Property-Based Testing**, **blocking `PreToolUse` / `PreTaskExec` + zero-credit `PostFileSave` command hooks**, **dynamic custom Powers (`plugin.json` + `SKILL.md` + `mcp.json`)**, and **Kiro Web/Crew AWS deployment** into a closed verification loop where Kiro itself enforces correctness invariants that raw chat cannot guarantee.

---

## 2. Verified Kiro Capabilities & `.kiro/` Schemas

### 2.1 Specs (`.kiro/specs/<feature-name>/`)

| Capability / Detail | Classification | Verification & Constraints | Source |
|---|---|---|---|
| Directory & core files | **FACT** | Stored in `.kiro/specs/<name>/`: `requirements.md` (or `bugfix.md` for Bugfix Specs), `design.md`, `tasks.md`. | [kiro.dev/docs/specs.md](https://kiro.dev/docs/specs.md) |
| Feature Spec workflows | **FACT** | Supports **Requirements-First** (`requirements.md` -> `design.md` -> `tasks.md`), **Design-First** (`design.md` -> `requirements.md` -> `tasks.md`), and **Quick Spec** (front-loaded Q&A, generates all 3 without approval gates). | [kiro.dev/docs/specs/feature-specs.md](https://kiro.dev/docs/specs/feature-specs.md), [quick-spec.md](https://kiro.dev/docs/specs/quick-spec.md) |
| EARS Requirement Syntax | **FACT** | `requirements.md` uses EARS notation: `WHEN [condition/event] THE SYSTEM SHALL [expected behavior]`. Required for automated requirements analysis and PBT extraction. | [kiro.dev/docs/specs/feature-specs.md](https://kiro.dev/docs/specs/feature-specs.md) |
| Bugfix Spec Syntax | **FACT** | Uses `bugfix.md` with three EARS blocks: **Current Behavior (Defect)**, **Expected Behavior (Correct)**, and **Unchanged Behavior (Regression Prevention)** (`SHALL CONTINUE TO`). | [kiro.dev/docs/specs/bugfix-specs.md](https://kiro.dev/docs/specs/bugfix-specs.md) |
| Wave-Based Execution | **FACT** | When running all tasks, Kiro builds a dependency graph of `tasks.md` and executes **waves sequentially** while tasks **within each wave run concurrently**. Available across IDE, CLI (`/spec run <name>`), Web, and Mobile. | [kiro.dev/docs/specs.md](https://kiro.dev/docs/specs.md) |
| Analyze Requirements | **FACT** | Cross-requirement check catching logical inconsistencies, ambiguities, conflicting constraints, and missing edge cases. Supported on IDE & CLI for Feature Specs (not Web). | [kiro.dev/docs/specs/analyze-requirements.md](https://kiro.dev/docs/specs/analyze-requirements.md) |
| Correctness (Property-Based Testing) | **FACT** | **IDE-only** (`✓` IDE, `—` CLI/Web/Mobile). Extracts universal properties from EARS requirements during Design phase, generates randomized test cases with counter-example **shrinking**, and links properties back to requirements/tasks. | [kiro.dev/docs/specs/correctness.md](https://kiro.dev/docs/specs/correctness.md) |

---

### 2.2 Steering (`.kiro/steering/` & `AGENTS.md`)

| Capability / Detail | Classification | Verification & Constraints | Source |
|---|---|---|---|
| Locations & precedence | **FACT** | Workspace: `.kiro/steering/*.md` (IDE, CLI, Web, Mobile). Global: `~/.kiro/steering/*.md` (IDE, CLI; uploadable to Cloud Config for Web). Workspace steering overrides global steering on conflicts. | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| Foundation steering files | **FACT** | IDE **Generate Steering Docs** creates `product.md`, `tech.md`, and `structure.md` (included in every interaction by default). | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| Inclusion Mode: `always` | **FACT** | Default when frontmatter is omitted, or explicit `inclusion: always` in top-of-file YAML frontmatter (`---` on line 1, no leading blank lines). | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| Inclusion Mode: `fileMatch` | **FACT** | `inclusion: fileMatch` + `fileMatchPattern: "glob"` or array `["**/*.ts", "**/*.tsx"]`. Loaded dynamically when interacting with matching files. | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| Inclusion Mode: `manual` | **FACT** | `inclusion: manual`. Loaded on demand via `#filename` in chat or `/filename` slash command. Replaces IDE 0.x `userTriggered` hooks for on-demand workflows. | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md), [0x-reference.md](https://kiro.dev/docs/ide/0x-reference.md) |
| Inclusion Mode: `auto` | **FACT** | `inclusion: auto` + required `name` and `description`. Kiro matches requests against `description` (and exposes `/name` slash command). Supported in IDE, Web, Mobile, and CLI V3 (partial in CLI V1/V2). | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| `AGENTS.md` support | **FACT** | Open `agents.md` standard supported in workspace root, `~/.kiro/steering/`, and **subdirectories** (e.g., `services/api/AGENTS.md`). **Does NOT support inclusion modes** — always included when in scope. | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |
| Custom agent caveat | **FACT** | Custom agents (`.kiro/agents/*.md\|*.json`) do **not** auto-load steering files; they must declare `"resources": ["file://.kiro/steering/**/*.md"]`. | [kiro.dev/docs/steering.md](https://kiro.dev/docs/steering.md) |

---

### 2.3 Hooks (`.kiro/hooks/*.json`) — Schema & Exact Event Triggers

#### Official Standalone Schema (`IDE 1.0+` & `CLI V3`)

**FACT** (`https://kiro.dev/docs/hooks.md`, `https://kiro.dev/docs/ide/whats-new-v1/hooks.md`, `https://kiro.dev/docs/cli/v3/hooks-migration.md`):
Standalone workspace hooks live in `.kiro/hooks/<id>.json` (and global CLI V3 hooks in `~/.kiro/hooks/*.json`). They share a validated `"version": "v1"` schema across IDE and CLI:

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "unique-hook-name",
      "description": "Optional documentation string",
      "enabled": true,
      "trigger": "PostFileSave",
      "matcher": "^modern_target/.*\\.py$",
      "timeout": 60,
      "action": {
        "type": "command",
        "command": "python parity_engine/differential_runner.py"
      }
    }
  ]
}
```

- **Action types**:
  - `"type": "command"` (`command` required): Runs a shell command in the project root; receives JSON event context on **STDIN**; **does NOT consume Kiro credits** (`https://kiro.dev/docs/hooks/actions.md`). IDE default timeout: `60` seconds (`"timeout"`, `0` disables). CLI inline profile hooks use `timeout_ms` (default `30000`) and `cache_ttl_seconds`.
  - `"type": "agent"` (`prompt` required): Injects a prompt into the agent loop; **consumes Kiro credits**; cannot block triggers.
- **Doc Discrepancy Note (`FACT`)**: `https://kiro.dev/docs/ide/0x-reference.md` documents legacy IDE 0.x `.kiro.hook` files (`when.type` / `then`), and includes a transitional snippet mixing `"version": "v1"` with `"when"`/`"then"` (`fileEdited`). By contrast, all three current authoritative references — `hooks.md`, `hooks/types.md`, and `ide/whats-new-v1/hooks.md` — specify `"trigger"` + `"matcher"` + `"action"` with **PascalCase** triggers (`PostFileSave`, `Stop`, etc.). **Never** use invented keys like `"event"` or `"filter": {"fileMatch": ...}` (neither v1 nor 0.x uses those!).

#### Authoritative Trigger Reference (`https://kiro.dev/docs/hooks/types.md` & `ide/whats-new-v1/hooks.md`)

| Canonical v1 `trigger` (PascalCase) | Legacy 0.x / CLI 2.x Name | Surfaces (`IDE` / `CLI` / `Web`) | `matcher` Evaluates Against | Can Block? / Special Return |
|---|---|---|---|---|
| `SessionStart` | `agentSpawn` (`AgentSpawn` alias) | IDE ✓, CLI V3 ✓, Web ✓ | Not evaluated (`—`) | No. STDOUT added to context (exit `0`). |
| `UserPromptSubmit` | `promptSubmit` / `userPromptSubmit` | IDE ✓, CLI ✓, Web ✓ | Prompt text | **IDE only** (non-zero blocks in IDE). CLI V3 forwards output/exit code instead of blocking. |
| `PreToolUse` | `preToolUse` | IDE ✓, CLI ✓, Web ✓ | Tool ID, category (`read`, `write`, `shell`, `web`, `spec`, `subagent`, `context`), `@mcp`, `@powers`, `@builtin`, `@<server>`, `@<server>/<tool>`, or regex | **Yes** (exit code `2` blocks; CLI 3.4+/IDE 1.4.236+ STDOUT JSON `hookSpecificOutput.permissionDecision` `allow\|ask\|deny` + `updatedInput`). |
| `PermissionRequest` | *(none; `permissionRequest` alias)* | IDE 1.4.236+ ✓, CLI V3 3.4.0+ ✓ | Same as `PreToolUse` | **Command-only**. STDOUT JSON `hookSpecificOutput.decision.behavior`: `"allow"` or `"deny"`; exit `2` denies. |
| `PostToolUse` | `postToolUse` | IDE ✓, CLI ✓, Web ✓ | Same as `PreToolUse` | No (tool already ran; exit != 0 warns). |
| `PostFileCreate` | `fileCreated` | IDE ✓, CLI V3 ✓, Web — | File path (regex) | No. **Fires on agent file changes only** (not human edits). |
| `PostFileSave` | `fileEdited` | IDE ✓, CLI V3 ✓, Web — | File path (regex) | No. **Fires on agent file changes only** (not human edits). |
| `PostFileDelete` | `fileDeleted` | IDE ✓, CLI V3 ✓, Web — | File path (regex) | No. **Fires on agent file changes only** (not human edits). |
| `PreTaskExec` | `preTaskExecution` | IDE ✓, CLI V3 ✓, Web — | Not evaluated (`—`) | **Yes** (exit code `2` blocks spec task start). |
| `PostTaskExec` | `postTaskExecution` | IDE ✓, CLI V3 ✓, Web — | Not evaluated (`—`) | No. |
| `Stop` | `agentStop` / `stop` | IDE ✓, CLI ✓, Web ✓ | Not evaluated (`—`) | Continues turn if exit `1` or STDOUT JSON `{"decision": "block", "reason": "..."}`. Supports `confirm` / `confirmCommand` UI prompt. |
| `PreCompact` / `PostCompact` | *(none)* | IDE 1.4.121+ ✓, CLI V3 3.1.0+ ✓ | Not evaluated (`—`) | `PreCompact` exit `2` cancels compaction; `PostCompact` injects guidance post-summary. |
| `SubagentStop` | *(none)* | CLI V3 only | Subagent name regex / `*` | Exit `1` (STDERR) or exit `0` JSON continues subagent one more turn. |
| `SessionEnd` | *(none)* | CLI V3 only | Not evaluated (`—`) | No (cleanup only; output not read by agent). |
| `Manual` | `userTriggered` (0.x IDE) | Web ✓ (creatable), CLI V3 (listed, not invokable), IDE (legacy 0.x runnable only) | `—` | **No v1 IDE creation**: use a `manual` Steering file (`/filename`) for new IDE on-demand workflows. |

---

### 2.4 MCP (`mcp.json`), Tool Search, Powers, & Skills

| Capability / Detail | Classification | Verification & Constraints | Source |
|---|---|---|---|
| Workspace & User MCP paths | **FACT** | Workspace: **`.kiro/settings/mcp.json`**. User/Global: **`~/.kiro/settings/mcp.json`**. Priority: Agent Config `mcpServers` > Workspace `.kiro/settings/mcp.json` > Global `~/.kiro/settings/mcp.json`. | [kiro.dev/docs/mcp/configuration.md](https://kiro.dev/docs/mcp/configuration.md) |
| `mcp.json` server schema | **FACT** | Top-level `"mcpServers": { "<name>": { ... } }`. **Local stdio**: `command` (req), `args`, `env` (`"${VAR}"`), `disabled`, `autoApprove` (`["*"]` or tool list), `disabledTools`, CLI `timeout`/`timeoutMs`. **Remote**: `url` (HTTPS or `http://localhost`), `headers`, `env`, `oauth`, `oauthScopes`, `disabled`, `autoApprove`, `disabledTools`. | [kiro.dev/docs/mcp/configuration.md](https://kiro.dev/docs/mcp/configuration.md) |
| Web MCP limitation | **FACT** | Kiro Web **only supports local stdio MCP servers** in `.kiro/settings/mcp.json` or sandbox settings; remote HTTP/SSE MCP servers and custom `oauth` config are **not** supported in Web/Mobile. | [kiro.dev/docs/mcp/usage.md](https://kiro.dev/docs/mcp/usage.md), [configuration.md](https://kiro.dev/docs/mcp/configuration.md) |
| Tool Search (on-demand MCP) | **FACT** | Enabled by default in IDE 1.3+ and CLI V3 (`tool_load` -> `tool_call`). Keeps unused MCP schemas out of the prompt until needed. | [kiro.dev/docs/mcp/tool-search.md](https://kiro.dev/docs/mcp/tool-search.md) |
| MCP security gates | **FACT** | 1) `${ENV_VAR}` expansion in IDE requires explicit approval in **Mcp Approved Env Vars** settings; 2) `.env` files are **not** auto-loaded by CLI; 3) Untrusted workspaces force approval on every MCP call, ignoring `autoApprove`. | [kiro.dev/docs/mcp/configuration.md](https://kiro.dev/docs/mcp/configuration.md), [usage.md](https://kiro.dev/docs/mcp/usage.md) |
| Kiro Powers (Agent Plugins) | **FACT** | Directory containing required **`plugin.json`** (`$schema`: `https://agent-plugins.org/schemas/1.0.0/plugin.schema.json`, `name`, `version`, `description`, `author`, `keywords`), optional **`skills/<name>/SKILL.md`** (+ `scripts/`, `references/`), and optional **`mcp.json`** (`$schema`: `https://agent-plugins.org/schemas/1.0.0/mcp.schema.json`). Activates dynamically by `keywords`; Kiro namespaces bundled servers as `power-<power>-<server>`. Supported in IDE, CLI V3, Web, Mobile (creation in IDE & CLI V3). | [kiro.dev/docs/powers.md](https://kiro.dev/docs/powers.md), [powers/create.md](https://kiro.dev/docs/powers/create.md) |
| Agent Skills | **FACT** | Open `agentskills.io` standard under `.kiro/skills/` (workspace) or `~/.kiro/skills/` (global). Progressive disclosure (name/description -> full `SKILL.md` -> scripts/references); invocable via `/skill-name`. Custom agents must opt in via `"resources": ["skill://.kiro/skills/*/SKILL.md"]`. | [kiro.dev/docs/skills.md](https://kiro.dev/docs/skills.md) |

---

### 2.5 Pricing, Credits, Models & Hackathon Allowances

| Item | Classification | Verified Fact / Constraint | Source |
|---|---|---|---|
| Kiro Pricing Tiers (`2026`) | **FACT** | **Free**: `$0/mo`, **50 credits/mo** (no add-ons; open-weight + Claude Sonnet 4.5 + Auto; **no Kiro Web**). **Pro**: `$20/mo`, **1,000 credits**. **Pro+**: `$40/mo`, **2,000 credits**. **Pro Max**: `$100/mo`, **5,000 credits**. **Power**: `$200/mo`, **10,000 credits**. Add-on credits: **`$0.04/credit`** (paid tiers). Teams: `$20/seat/mo` (500 pooled credits/seat). | [kiro.dev/pricing/](https://kiro.dev/pricing/), [billing.md](https://kiro.dev/docs/billing.md), [authentication.md](https://kiro.dev/docs/getting-started/authentication.md) |
| First-Time Upgrade Free Trial | **FACT** | Effective **Nov 1, 2026**: first upgrade from Kiro Free gives the **rest of that month on Pro free** + **500 trial credits** (valid 12 months, no monthly expiry). Plan fees/credits prorated to the second. | [kiro.dev/docs/billing.md](https://kiro.dev/docs/billing.md) |
| Model Credit Multipliers | **FACT** | Fractional billing (`0.01` increments) relative to `Auto (1.0x)`: `Qwen3 Coder Next` (`0.05x`), `Claude Haiku 5.5` (`0.06x` <=100K, `0.3x` >100K), `DeepSeek 3.2` (`0.25x`), `MiniMax M2.5` (`0.25x`), `GPT-5.6 Luna` (`0.6x` <=272K), `Claude Sonnet 5.5 / 4.5` (`1.3x`), `Claude Opus 5.5` (`2.0x`), `GPT-5.6 Terra` (`2.2x` <=272K), `GPT-5.6 Sol` (`4.4x` <=272K). | [kiro.dev/docs/models.md](https://kiro.dev/docs/models.md) |
| Kiroween Hackathon Credits | **FACT** *(cross-referenced with `#36`)* | Kiroween 2026 Devpost offers registered participants **4,000 free Kiro credits** via the Devpost **Resources** credit request form (closes **Dec 1, 2026 12:00 PM PST**, redeem by Dec 4, expire Dec 31) using Kiro User ID / AWS Account ID. | [kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `#36` |
| Kiro Students Tier | **FACT** *(via search index)* | Eligible university students (SheerID verification across 120+ institutions) get **1 year free with 1,000 credits/mo**, Kiro Web, and premium models without a credit card. | [kiro.dev (via search)](https://kiro.dev) |
| Headless CI Auth (`KIRO_API_KEY`) | **FACT** | `kiro-cli chat --no-interactive "..."` with `KIRO_API_KEY` is **only available on paid tiers** (Pro, Pro+, Pro Max, Power), not Free tier. | [kiro.dev/docs/getting-started/authentication.md](https://kiro.dev/docs/getting-started/authentication.md) |

---

### 2.6 AWS Integration Points

| AWS Surface / Feature | Classification | Concrete Capability & Setup Trap | Source |
|---|---|---|---|
| Auth & Identity | **FACT** | Supports GitHub, Google, **AWS Builder ID**, **AWS IAM Identity Center (IdC)**, and external OIDC. Builder ID & IdC support auto-reconnect prompts in IDE and device-flow login in remote CLI. | [kiro.dev/docs/getting-started/authentication.md](https://kiro.dev/docs/getting-started/authentication.md) |
| Official AWS MCP & Curated Powers | **FACT** | Official `awslabs.aws-documentation-mcp-server` (`mcp_aws_docs_search_documentation`, `read_documentation`, `recommend`). **Windows trap**: `mcp/examples.md` specifies `uv tool run --from awslabs.aws-documentation-mcp-server@latest awslabs.aws-documentation-mcp-server.exe` on Windows instead of `uvx`. Curated Powers registry includes **Strands SDK** and **AWS Aurora**. | [kiro.dev/docs/mcp/examples.md](https://kiro.dev/docs/mcp/examples.md), [powers.md](https://kiro.dev/docs/powers.md) |
| Kiro Crew Artifact Deploy (to user AWS) | **FACT** | Deploys `kind: "webapp"` artifacts to the user's own AWS account in 3 tiers: **Static** (S3 + shared CloudFront `kirocrew-deploy-base`), **Fullstack** (+ Lambda Function URL behind `/api/*`), **Stateful** (+ DynamoDB). Supports 72h TTL auto-reaper Lambda (`install-reaper.sh`) or persistent (`ttl_hours: 0`). | [kiro.dev/docs/crew/features/artifact-deploy.md](https://kiro.dev/docs/crew/features/artifact-deploy.md) |
| Amazon Bedrock Knowledge Bases | **FACT** | Kiro Crew Knowledge Library (0.12+) supports registering an existing **Amazon Bedrock Knowledge Base** and querying it live in the user's AWS account without local re-ingestion. | [kiro.dev/docs/crew/features/knowledge.md](https://kiro.dev/docs/crew/features/knowledge.md) |
| AWS CloudTrail Auditing & Regions | **FACT** | Kiro logs service MCP calls (`ListTools`, `CallReadOnlyTool`, `CallPrivilegedTool`) as `AwsMcpEvent` (`codewhisperer-mcp.amazonaws.com`) in `us-east-1` and `eu-central-1` (note: does **not** log user-added custom MCP servers). Inference regions: US (`us-east-1`, `us-west-2`, `us-east-2`) and EU (`eu-central-1`, `eu-west-1`, `eu-west-3`, `eu-north-1`, `eu-south-1`, `eu-south-2`). | [kiro.dev/docs/enterprise/monitor-and-track/cloudtrail.md](https://kiro.dev/docs/enterprise/monitor-and-track/cloudtrail.md), [models.md](https://kiro.dev/docs/models.md) |

### 2.7 Kiro Crew Apps (`app.json` — Bonus Prize Path)

- **Schema & Capabilities (`FACT`)**: A Kiro Crew App is packaged via **`app.json`** (at repo root or subdirectory) with required fields `name` (kebab-case), `version` (semver), `displayName`, and `description`, plus optional `agents`, `skills`, `sops`, `mcpServers` (same format as `mcp.json`), `crons`, `ui` (`pages` / `entryPoint`), and `author`/`license`/`tags` (`https://kiro.dev/docs/crew/apps/manifest.md`).
- **Local Dev & Lifecycle (`FACT`)**: Supports `curl -X POST http://localhost:5476/api/apps/install -d '{"source": "/path/to/my-app"}'` and `kirocrew app dev <name>`. Third-party apps are disabled by default until trusted by the user (`https://kiro.dev/docs/crew/apps.md`).
- **Hackathon Leverage (`INFERENCE`)**: Packaging an app with a valid `app.json` (while preserving root `.kiro/` for Kiroween eligibility) unlocks the stackable **Best Kiro Crew App** bonus prize (`#36`).

---

## 3. Audit of Existing `necrocode/` `.kiro/` & MCP Files

Inspected directly on `2026-11-25` under `workspace/hackathons/kiroween/necrocode/`:

| Artifact Audited | Severity | Exact Defect Observed | Required Fix vs Official `kiro.dev/docs/` |
|---|---|---|---|
| `.kiro/hooks/parity-verifier.json` (L1–13) | **BLOCKER** | 1) Missing `"version": "v1"` and `"hooks": [...]` array wrapper.<br>2) Uses invented key `"event": "PostFileSave"` instead of `"trigger": "PostFileSave"`.<br>3) Uses invented `"filter": {"fileMatch": "modern_target/**/*.py"}` instead of regex `"matcher": "^modern_target/.*\\.py$"`.<br>4) Assumes human editor saves trigger it (`how.txt` L21 says Kiro edits trigger it, which is true for agent edits, but manual human saves will NOT fire `PostFileSave`). | Rewrite using the canonical `version: "v1"` schema (`hooks.md` / `ide/whats-new-v1/hooks.md`), and add a `PreTaskExec` or `Stop` verification gate for end-to-end safety. |
| `mcp.json` (L1–9) | **BLOCKER** | Placed at repo root (`necrocode/mcp.json`) instead of **`.kiro/settings/mcp.json`**. Kiro IDE/CLI/Web only auto-load workspace MCP servers from `.kiro/settings/mcp.json` (repo-root `mcp.json` is ignored unless inside a Power folder with `plugin.json`). | Move to `.kiro/settings/mcp.json` (or package into a valid Power with `plugin.json` + `skills/` + `mcp.json`), and add `"disabled": false` + explicit `"autoApprove"` list. |
| `mcp/ast_server.py` (L103–155) | **BLOCKER** | 1) Does not handle MCP `initialize` properly (returns empty `result: {}` instead of `protocolVersion`, `capabilities`, `serverInfo`).<br>2) Replies to JSON-RPC notifications (`notifications/initialized`, no `"id"`) with `{"jsonrpc": "2.0", "id": null, "result": {}}`, violating JSON-RPC 2.0 / MCP stdio spec.<br>3) `extract_invariants()` (L75–101) returns hardcoded 2011 billing constants rather than inspecting the actual file.<br>4) `necrocode_extract_invariants` `inputSchema` omits `"properties": {}`. | Implement proper MCP `initialize` handshake, suppress stdout replies when `"id" not in req`, add `"properties": {}` (or use official `mcp` Python SDK `FastMCP`), and parse AST/invariants dynamically. |
| `.kiro/specs/resurrection/requirements.md` (L1–19) | **MAJOR** | 1) Does not use Kiro's **EARS syntax** (`WHEN ... THE SYSTEM SHALL ...`), so IDE `Correctness` PBT extraction and `Analyze Requirements` cannot extract formal properties.<br>2) Line 17 specifies `service.py`, contradicting `design.md` (L8) and `tasks.md` (L10) which specify `engine.py`.<br>3) `design.md` omits endpoint request/response contracts for `/api/v1/settle`, `/api/v1/health`, `/api/v1/verify-parity`. | Rewrite functional requirements in EARS notation, unify `engine.py` vs `service.py`, and document full REST schemas + extracted PBT properties in `design.md`. |
| `.kiro/steering/modernization-rules.md` (L1–27) | **MINOR** | Valid as implicit `always` steering, but lacks explicit YAML frontmatter (`--- inclusion: always ---`), companion foundation files (`product.md`, `tech.md`, `structure.md`), and domain-scoped `fileMatch` steering (e.g., separate rules for `legacy_source/**` vs `modern_target/**`). | Add explicit YAML frontmatter (`inclusion: always` or `fileMatch`), plus `product.md`, `tech.md`, `structure.md`, and/or `AGENTS.md`. |
| `.kiro/specs/resurrection/tasks.md` (L1–20) | **MINOR** | Uses custom `[BLOCKING: Wave 1]` headings. Wave-dependent execution works via dependency references, but lacks task-level property test links and verification acceptance commands. | Reference EARS requirement IDs and PBT checks per task so Kiro IDE spec runner tracks wave status cleanly. |

### Exact Corrected `.kiro/hooks/parity-verifier.json` (Verified against `kiro.dev/docs/hooks.md`)

```json
{
  "version": "v1",
  "hooks": [
    {
      "name": "necrocode-parity-verifier",
      "description": "Runs differential parity verification whenever the Kiro agent saves Python files in modern_target/.",
      "enabled": true,
      "trigger": "PostFileSave",
      "matcher": "^modern_target/.*\\.py$",
      "timeout": 60,
      "action": {
        "type": "command",
        "command": "python parity_engine/differential_runner.py"
      }
    }
  ]
}
```

---

## 4. Load-Bearing Capability Matrix & Local/Infra Traps

### 4.1 Load-Bearing vs. Cosmetic Kiro Usage (`INFERENCE`)

| Kiro Primitive | Cosmetic Usage (Judges Penalize) | Load-Bearing Usage (Impossible Without Kiro) |
|---|---|---|
| **Specs + EARS + PBT** | Static `requirements.md`/`tasks.md` written post-hoc after manual coding. | EARS invariants in `requirements.md` drive IDE **Property-Based Testing** + `Analyze Requirements`, and **wave-based execution** builds and verifies multi-module code in dependency order. |
| **Hooks** | A dummy `echo` or broken JSON file that never fires. | Zero-credit `PostFileSave` / `PreToolUse` / `PreTaskExec` command hooks (`exit 2` blocking gates) that physically prevent the agent from completing a wave or writing protected paths when invariants/tests fail. |
| **Steering & `AGENTS.md`** | Generic "write clean code" markdown. | Layered `always` + `fileMatch` + `manual` (`/workflow`) steering + subdirectory `AGENTS.md` enforcing runtime-specific invariants and safety rules per subsystem. |
| **Powers & Custom MCP** | Hardcoded stub tools in an unused root `mcp.json`. | Valid `.kiro/settings/mcp.json` or installable **Power** (`plugin.json` + `skills/` + `mcp.json`) supplying live domain inspection/execution tools (and AWS Docs / CDK / Bedrock / external runtime bridges) loaded on demand via Tool Search. |
| **AWS Integration** | Mentioning "AWS" in README without live integration. | Real **Kiro Crew Artifact Deploy** (S3 + CloudFront + Lambda/DynamoDB), **Bedrock Knowledge Base** grounding, or AWS CDK / Bedrock / Strands SDK integration deployed and live-demoed. |

### 4.2 Local Dev, Windows & Sandbox Traps (`FACT`)

1. **Windows Shell & `uv` Differences**: Kiro CLI `PreToolUse` uses `execute_pwsh` on Windows vs `execute_bash` on macOS/Linux (tags `"shell"` match both; `mcp/examples.md` notes Windows requires `uv tool run --from ... <exe>` instead of `uvx` for Python MCP servers).
2. **File Hooks Do Not Fire on Human Edits**: `PostFileCreate`, `PostFileSave`, and `PostFileDelete` respond **only** to edits made by the Kiro agent, never manual IDE saves by a human.
3. **MCP Env Vars & `.env` Trap**: Kiro CLI does **not** auto-load `.env` files into MCP server environments, and Kiro IDE blocks `${VAR}` expansion until approved in **Mcp Approved Env Vars**.
4. **Untrusted Workspace Gate**: In untrusted workspaces, `autoApprove` in `.kiro/settings/mcp.json` is ignored and every MCP tool call prompts manually.
5. **Kiro Web Constraints**: Kiro Web requires a paid tier (Pro+), supports **only local `stdio` MCP servers** (no remote HTTP/SSE MCPs), and does **not** support `PostFileSave`/`PreTaskExec` file/task hooks or `Analyze Requirements`/`Correctness` PBT.

---

## 5. Recommended Day-1 60-Minute Integration Spike & `--offline-fallback`

1. **Minutes 0–15 — Clean `.kiro/` Contract Verification**:
   - Place `.kiro/settings/mcp.json` (not repo root), validate any `.kiro/hooks/*.json` against `{"version": "v1", "hooks": [...]}`, and verify `python -m json.tool` passes on all JSON configs.
   - Verify custom MCP stdio server handles `initialize` -> `notifications/initialized` (no stdout reply!) -> `tools/list` -> `tools/call` cleanly using a 10-line Python JSON-RPC harness.
2. **Minutes 15–35 — Live Kiro IDE Hook & Wave Smoke Test**:
   - Open workspace in **Kiro IDE** (ensure workspace is **Trusted**), confirm MCP server connects in the Kiro MCP panel, confirm Steering files appear in **Agent Steering & Skills**, and trigger one agent file edit to prove `PostFileSave` command hook executes with exit `0` (and test a deliberate `PreToolUse` `exit 2` block).
3. **Minutes 35–50 — EARS Spec + PBT Verification**:
   - Author 3+ EARS requirements (`WHEN ... THE SYSTEM SHALL ...`), run **Analyze Requirements**, and verify IDE **Correctness (PBT)** extracts testable invariants.
4. **Minutes 50–60 — Credit & AWS Preflight + `--offline-fallback` Boundary**:
   - Check Kiro tier/credits (claim Kiroween 4,000-credit promo early if available; use `Auto` `1.0x` or `MiniMax M2.5` `0.25x` / `Qwen3 Coder Next` `0.05x` for high-volume loops, reserving `Opus 5.5` / `GPT-5.6 Sol` for architecture/hard bugs; keep deterministic verification in **0-credit command hooks**).
   - Isolate any live AWS / LLM / external MCP adapter behind a clean interface with `--offline-fallback` (deterministic local fixtures + local AST/test runner) so judges and CI can verify every workflow end-to-end with zero cloud keys or Kiro credits required.

---

## 6. Sources (Accessed `2026-11-25`)

- Kiro Documentation Index: `https://kiro.dev/llms.txt`
- Kiro Specs, Feature Specs, Bugfix Specs, Quick Spec, Analyze Requirements, Correctness (PBT):
  - `https://kiro.dev/docs/specs.md`
  - `https://kiro.dev/docs/specs/feature-specs.md`
  - `https://kiro.dev/docs/specs/bugfix-specs.md`
  - `https://kiro.dev/docs/specs/quick-spec.md`
  - `https://kiro.dev/docs/specs/analyze-requirements.md`
  - `https://kiro.dev/docs/specs/correctness.md`
- Kiro Steering & `AGENTS.md`: `https://kiro.dev/docs/steering.md`
- Kiro Hooks, Types, Actions, Examples, Best Practices, IDE 1.0 Migration, 0.x Reference, CLI V3 Migration:
  - `https://kiro.dev/docs/hooks.md`
  - `https://kiro.dev/docs/hooks/types.md`
  - `https://kiro.dev/docs/hooks/actions.md`
  - `https://kiro.dev/docs/hooks/examples.md`
  - `https://kiro.dev/docs/hooks/best-practices.md`
  - `https://kiro.dev/docs/ide/whats-new-v1/hooks.md`
  - `https://kiro.dev/docs/ide/0x-reference.md`
  - `https://kiro.dev/docs/cli/v3/hooks-migration.md`
- Kiro MCP, Configuration, Usage, Tool Search, Examples, Custom Agents:
  - `https://kiro.dev/docs/mcp/configuration.md`
  - `https://kiro.dev/docs/mcp/usage.md`
  - `https://kiro.dev/docs/mcp/tool-search.md`
  - `https://kiro.dev/docs/mcp/examples.md`
  - `https://kiro.dev/docs/custom-agents/configuration-reference.md`
- Kiro Powers & Agent Skills:
  - `https://kiro.dev/docs/powers.md`
  - `https://kiro.dev/docs/powers/create.md`
  - `https://kiro.dev/docs/skills.md`
- Kiro Pricing, Billing, Models, Authentication, & AWS Integrations:
  - `https://kiro.dev/pricing/`
  - `https://kiro.dev/docs/billing.md`
  - `https://kiro.dev/docs/models.md`
  - `https://kiro.dev/docs/getting-started/authentication.md`
  - `https://kiro.dev/docs/crew/features/artifact-deploy.md`
  - `https://kiro.dev/docs/crew/features/knowledge.md`
  - `https://kiro.dev/docs/enterprise/monitor-and-track/cloudtrail.md`
- Kiro Crew Apps & Manifest:
  - `https://kiro.dev/docs/crew/apps.md`
  - `https://kiro.dev/docs/crew/apps/manifest.md`
- Kiroween 2026 Hackathon Devpost (direct HTTP returned 403; cross-referenced with `#36`): `https://kiroween2026.devpost.com/`
- Audited Local Files:
  - `<prior-audit-dir>/necrocode/.kiro/hooks/parity-verifier.json`
  - `<prior-audit-dir>/necrocode/.kiro/steering/modernization-rules.md`
  - `<prior-audit-dir>/necrocode/.kiro/specs/resurrection/requirements.md`
  - `<prior-audit-dir>/necrocode/.kiro/specs/resurrection/design.md`
  - `<prior-audit-dir>/necrocode/.kiro/specs/resurrection/tasks.md`
  - `<prior-audit-dir>/necrocode/mcp.json`
  - `<prior-audit-dir>/necrocode/mcp/ast_server.py`
