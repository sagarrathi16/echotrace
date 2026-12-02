#!/usr/bin/env node
/**
 * EchoTrace: Acoustic Code Sonar — Kiro Verification Gate (`npm run verify:kiro`)
 * Cross-platform Node gate invoked by `.kiro/hooks/trace-a11y-gate.json`,
 * developer manual checks, and CI. Supports:
 *   --session-start, --changed, --pre-task, --stop-gate, --offline-fallback,
 *   --validate-manifests, --validate-crew, --test-negative-fixture
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const isStopGate = args.has('--stop-gate');
const isSessionStart = args.has('--session-start');

const REQUIRED_MCP_TOOLS = [
  'inspect_trace',
  'sonify_hotspots',
  'check_aria_invariants',
  'compare_traces',
  'export_bugfix_spec',
];

const AGENT_NAMES = ['trace-profiler', 'audio-composer', 'aria-navigator'];
const REQUIRED_SKILLS = ['echotrace-profiler', 'echotrace-sonar', 'echotrace-a11y'];

function fail(failures) {
  const reason = failures.join('; ');
  if (isSessionStart) {
    process.stdout.write(
      `[EchoTrace SessionStart] WARNING: ${failures.length} Kiro harness check(s) need attention: ${reason}\n`
    );
    process.exit(0);
  }
  if (isStopGate) {
    // Official Kiro Stop hook contract: exit 0 with {"decision": "block", "reason": "..."} on STDOUT
    process.stdout.write(JSON.stringify({ decision: 'block', reason }) + '\n');
    process.exit(0);
  }
  for (const msg of failures) {
    process.stderr.write(`[verify-kiro FAIL] ${msg}\n`);
  }
  process.exit(2);
}

if (args.has('--test-negative-fixture')) {
  fail(['Negative invariant fixture triggered: simulated broken role="treegrid" / maxSteps / anomaly-gain violation']);
}

const failures = [];

function checkJson(relPath, validator) {
  const full = resolve(root, relPath);
  if (!existsSync(full)) {
    failures.push(`Missing required file: ${relPath}`);
    return null;
  }
  try {
    const parsed = JSON.parse(readFileSync(full, 'utf8'));
    if (validator) validator(parsed, relPath);
    return parsed;
  } catch (err) {
    failures.push(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

// 1. Validate Kiro v1 hooks schema (including SessionStart + PostFileSave + PreTaskExec + Stop)
checkJson('.kiro/hooks/trace-a11y-gate.json', (data, rel) => {
  if (data.version !== 'v1' || !Array.isArray(data.hooks)) {
    failures.push(`${rel} must declare "version": "v1" and "hooks" array`);
  }
  const triggers = new Set((data.hooks || []).map((h) => h.trigger));
  for (const req of ['SessionStart', 'PostFileSave', 'PreTaskExec', 'Stop']) {
    if (!triggers.has(req)) {
      failures.push(`${rel} missing required trigger: ${req}`);
    }
  }
});

// 2. Validate workspace MCP placement & non-existence of repo-root mcp.json
if (existsSync(resolve(root, 'mcp.json'))) {
  failures.push('Repo-root mcp.json is forbidden; register MCP exclusively under .kiro/settings/mcp.json');
}
checkJson('.kiro/settings/mcp.json', (data, rel) => {
  const srv = data.mcpServers?.['trace-sonifier'];
  if (!srv) {
    failures.push(`${rel} missing mcpServers.trace-sonifier`);
    return;
  }
  const approved = new Set(Array.isArray(srv.autoApprove) ? srv.autoApprove : []);
  for (const tool of REQUIRED_MCP_TOOLS) {
    if (!approved.has(tool)) {
      failures.push(`${rel} missing autoApprove tool: ${tool}`);
    }
  }
});

// 3. Validate Kiro Power manifests & launcher
checkJson('.kiro/powers/echotrace/plugin.json', (data, rel) => {
  if (!data.$schema?.includes('plugin.schema.json')) failures.push(`${rel} missing $schema`);
});
checkJson('.kiro/powers/echotrace/mcp.json', (data, rel) => {
  if (!data.$schema?.includes('mcp.schema.json')) failures.push(`${rel} missing $schema`);
});
if (!existsSync(resolve(root, '.kiro/powers/echotrace/mcp-entry.mjs'))) {
  failures.push('Missing Power launcher: .kiro/powers/echotrace/mcp-entry.mjs');
}
if (!existsSync(resolve(root, '.kiro/powers/echotrace/skills/echotrace/SKILL.md'))) {
  failures.push('Missing Power skill: .kiro/powers/echotrace/skills/echotrace/SKILL.md');
}

// 4. Validate AGENTS.md & workspace skills (.kiro/skills/*/SKILL.md)
if (!existsSync(resolve(root, 'AGENTS.md'))) {
  failures.push('Missing root working agreement: AGENTS.md');
}
for (const skillName of REQUIRED_SKILLS) {
  const relSkill = `.kiro/skills/${skillName}/SKILL.md`;
  const fullSkill = resolve(root, relSkill);
  if (!existsSync(fullSkill)) {
    failures.push(`Missing workspace skill: ${relSkill}`);
  } else {
    const content = readFileSync(fullSkill, 'utf8');
    if (!/^---\r?\n[\s\S]*?name:\s*/m.test(content) || !/^description:\s*/m.test(content)) {
      failures.push(`${relSkill} must begin with valid YAML frontmatter containing name and description`);
    }
  }
}

// 5. Validate Kiro Crew manifest + synchronized agents in both agents/ and .kiro/agents/
checkJson('app.json', (data, rel) => {
  if (data.name !== 'echotrace' || !Array.isArray(data.agents) || !Array.isArray(data.skills)) {
    failures.push(`${rel} must define name="echotrace", agents[], and skills[]`);
  }
  const approved = new Set(
    Array.isArray(data.mcpServers?.['trace-sonifier']?.autoApprove)
      ? data.mcpServers['trace-sonifier'].autoApprove
      : []
  );
  for (const tool of REQUIRED_MCP_TOOLS) {
    if (!approved.has(tool)) {
      failures.push(`${rel} missing trace-sonifier autoApprove tool: ${tool}`);
    }
  }
});

for (const name of AGENT_NAMES) {
  const crewRel = `agents/${name}.json`;
  const kiroRel = `.kiro/agents/${name}.json`;
  const crewAgent = checkJson(crewRel, validateAgent);
  const kiroAgent = checkJson(kiroRel, validateAgent);
  if (crewAgent && kiroAgent && JSON.stringify(crewAgent) !== JSON.stringify(kiroAgent)) {
    failures.push(`${kiroRel} must stay synchronized with ${crewRel}`);
  }
}

function validateAgent(data, rel) {
  if (!Array.isArray(data.resources) || !data.resources.includes('file://.kiro/steering/**/*.md')) {
    failures.push(`${rel} must declare "resources" containing "file://.kiro/steering/**/*.md"`);
  }
  if (!Array.isArray(data.resources) || !data.resources.includes('skill://.kiro/skills/*/SKILL.md')) {
    failures.push(`${rel} must declare "resources" containing "skill://.kiro/skills/*/SKILL.md"`);
  }
  if (data.includeMcpJson !== true) {
    failures.push(`${rel} must set "includeMcpJson": true so trace-sonifier MCP tools load`);
  }
  if (!Array.isArray(data.permissions?.rules) || data.permissions.rules.length === 0) {
    failures.push(`${rel} must declare Kiro CLI V3 "permissions.rules"`);
  }
}

// 6. Validate Line-1 YAML frontmatter on steering files & EARS requirements
for (const st of [
  '.kiro/steering/product.md',
  '.kiro/steering/tech.md',
  '.kiro/steering/structure.md',
  '.kiro/steering/aria-audio-rules.md',
]) {
  const full = resolve(root, st);
  if (!existsSync(full)) {
    failures.push(`Missing steering file: ${st}`);
  } else {
    const firstLine = readFileSync(full, 'utf8').split(/\r?\n/, 1)[0].trim();
    if (firstLine !== '---') {
      failures.push(`${st} must start with YAML frontmatter delimiter --- on Line 1`);
    }
  }
}

const reqPath = resolve(root, '.kiro/specs/echotrace/requirements.md');
if (!existsSync(reqPath)) {
  failures.push('Missing EARS spec: .kiro/specs/echotrace/requirements.md');
} else {
  const reqText = readFileSync(reqPath, 'utf8');
  if (!/WHEN .+ THE SYSTEM SHALL /m.test(reqText)) {
    failures.push('.kiro/specs/echotrace/requirements.md must contain EARS WHEN ... THE SYSTEM SHALL clauses');
  }
}

for (const docPath of [
  'docs/KIRO_EVIDENCE.md',
  'docs/product/PRD.md',
  'docs/engineering/architecture.md',
  'docs/engineering/execution-plan.md',
  'docs/go-to-market/pitch-and-demo.md',
  'docs/submission/compliance-checklist.md',
]) {
  if (!existsSync(resolve(root, docPath))) {
    failures.push(`Missing local Kiro reference doc: ${docPath}`);
  }
}

// 7. Repo hygiene checks: .gitignore must not hide .kiro/agents/app.json, zero stale paths or legacy stubs
const gitignorePath = resolve(root, '.gitignore');
if (existsSync(gitignorePath)) {
  const gi = readFileSync(gitignorePath, 'utf8');
  if (/^\s*\.kiro\/?\s*$/m.test(gi) || /^\s*agents\/?\s*$/m.test(gi) || /^\s*app\.json\s*$/m.test(gi)) {
    failures.push('.gitignore must NEVER ignore .kiro, agents/, or app.json');
  }
}

const LEGACY_TOKENS = ['necrocode', 'billing_processor_2011', 'differential_runner', 'ast_server'];
const STALE_PATH_FILES = [
  'README.md',
  'KIRO_HANDOFF.md',
  'AGENTS.md',
  'app.json',
  'docs/KIRO_EVIDENCE.md',
  'docs/product/PRD.md',
  'docs/engineering/architecture.md',
  'docs/engineering/execution-plan.md',
  'docs/go-to-market/pitch-and-demo.md',
  'docs/submission/compliance-checklist.md',
  '.kiro/steering/structure.md',
];
for (const rel of STALE_PATH_FILES) {
  const full = resolve(root, rel);
  if (existsSync(full)) {
    const txt = readFileSync(full, 'utf8');
    if (/workspace[\\/]hackathons[\\/]kiroween/i.test(txt)) {
      failures.push(`${rel} contains stale workspace/hackathons/kiroween path reference`);
    }
  }
}

function walkNonDocs(dir) {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'docs' || entry === 'dist') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkNonDocs(full);
    } else if (/\.(md|json|mjs|js|ts|tsx|py)$/i.test(entry) && entry !== 'verify-kiro.mjs') {
      const txt = readFileSync(full, 'utf8').toLowerCase();
      for (const tok of LEGACY_TOKENS) {
        if (txt.includes(tok)) {
          failures.push(`Legacy contamination token "${tok}" found in ${relative(root, full)}`);
        }
      }
    }
  }
}
walkNonDocs(root);

// 8. Validate @echotrace/core invariants when built (Wave 1+)
const coreDist = resolve(root, 'packages/core/dist/index.js');
if (existsSync(coreDist)) {
  try {
    const core = await import(new URL(`file:///${coreDist.replace(/\\/g, '/')}`).href);
    if (typeof core.baseFrequencyHz === 'function' && core.baseFrequencyHz(6) <= core.baseFrequencyHz(1)) {
      failures.push('@echotrace/core invariant failed: baseFrequencyHz(6) must exceed baseFrequencyHz(1)');
    }
    if (typeof core.sonifyAnalysis === 'function') {
      const healthyProbe = core.sonifyAnalysis({
        language: 'typescript',
        totalEvents: 2,
        maxDepth: 1,
        hotspotCount: 0,
        haltedByLimit: false,
        hasException: false,
        rootNodes: [
          {
            id: 'root-1',
            parentId: null,
            name: 'ok',
            line: 1,
            depth: 1,
            selfSteps: 2,
            totalSteps: 2,
            loopTicks: 0,
            isHotspot: false,
            exception: null,
            limitExceeded: false,
            children: [],
          },
        ],
        hotspotFrames: [],
        diagnosticSummary: 'ok',
      });
      const firstCue = healthyProbe?.cues?.[0];
      if (firstCue && (firstCue.gain > 0.12 || firstCue.timbre !== 'sine')) {
        failures.push('@echotrace/core invariant failed: healthy shallow frame must stay soft sine (gain <= 0.12)');
      }
      if (firstCue && typeof firstCue.line !== 'number') {
        failures.push('@echotrace/core invariant failed: SonificationCue must expose numeric line for synchronized playback');
      }
    }
    if (typeof core.generateBugfixSpec === 'function') {
      const sampleSpec = core.generateBugfixSpec({
        language: 'typescript',
        totalEvents: 40,
        maxDepth: 2,
        hotspotCount: 1,
        haltedByLimit: false,
        hasException: false,
        rootNodes: [],
        hotspotFrames: [
          {
            id: 'hs-1',
            parentId: null,
            name: 'fetchUserOrders',
            line: 12,
            depth: 2,
            selfSteps: 24,
            totalSteps: 24,
            loopTicks: 24,
            isHotspot: true,
            exception: null,
            limitExceeded: false,
            children: [],
          },
        ],
        diagnosticSummary: 'Hotspot in fetchUserOrders',
      });
      if (
        typeof sampleSpec !== 'string' ||
        !sampleSpec.includes('Current Behavior') ||
        !sampleSpec.includes('Expected Behavior') ||
        !sampleSpec.includes('SHALL CONTINUE TO')
      ) {
        failures.push('@echotrace/core invariant failed: generateBugfixSpec() must emit 3-block Kiro bugfix.md format');
      }
    }
  } catch (err) {
    failures.push(`Failed loading @echotrace/core dist module: ${err.message}`);
  }
}

if (failures.length > 0) {
  fail(failures);
}

if (isSessionStart) {
  process.stdout.write(
    '[EchoTrace SessionStart] Standalone root verified. Rules: @echotrace/core limits (maxSteps=5000, timeoutMs=2500, maxSourceBytes=131072, maxProfileBytes=5242880), healthy baseline gain<=0.12 sine, Eyes-Free Mode (B), zero main-thread eval(). Skills: /echotrace-profiler, /echotrace-sonar, /echotrace-a11y. Deadline: Fri Dec 4 2:00 PM PT.\n'
  );
  process.exit(0);
}

process.stdout.write(
  `[verify-kiro PASS] manifests, skills, crew agents, hooks, and core checks green (${
    args.has('--offline-fallback') ? 'OFFLINE_FALLBACK' : 'LOCAL'
  }).\n`
);
process.exit(0);
