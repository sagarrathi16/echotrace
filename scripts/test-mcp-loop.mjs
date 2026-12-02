#!/usr/bin/env node
/**
 * Test the live trace-sonifier MCP loop: 
 * Run A -> Run B -> compare_traces -> export_bugfix_spec -> verify hotspotDelta < 0
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, '..', 'packages', 'mcp', 'dist', 'index.js');
const corePkg = join(here, '..', 'packages', 'core', 'src', 'presets.ts');

// Read the Hunt sources from presets
const presets = readFileSync(corePkg, 'utf8');
const runA = presets.match(/export const HUNT1_RUN_A_SOURCE = `([\s\S]*?)`;/)?.[1] || '';
const runB = presets.match(/export const HUNT1_RUN_B_SOURCE = `([\s\S]*?)`;/)?.[1] || '';

class Client {
  constructor() {
    this.proc = spawn(process.execPath, [entry], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.buffer = '';
    this.waiters = new Map();
    this.nextId = 1;
    
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk) => {
      this.buffer += chunk;
      let idx;
      while ((idx = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, idx);
        this.buffer = this.buffer.slice(idx + 1);
        const msg = JSON.parse(line);
        this.waiters.get(msg.id)?.(msg);
        this.waiters.delete(msg.id);
      }
    });
  }

  async request(method, params, id = this.nextId++) {
    return new Promise((resolve) => {
      this.waiters.set(id, resolve);
      this.proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
    });
  }

  async call(name, args) {
    const res = await this.request('tools/call', { name, arguments: args });
    return JSON.parse(res.result.content[0].text);
  }

  close() {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

async function main() {
  console.log('=== Starting live trace-sonifier MCP loop test ===\n');
  
  const c = new Client();
  
  // Initialize
  await c.request('initialize', { protocolVersion: '2024-11-05' });
  console.log('[1] MCP initialized\n');
  
  // Step 1: Run A - inspect_trace
  console.log('[2] Inspecting Hunt 1 Run A (N+1 cart lookup)...');
  const inspectA = await c.call('inspect_trace', { language: 'javascript', source: runA, maxSteps: 5000, timeoutMs: 2500 });
  console.log(`    - Total events: ${inspectA.analysis.totalEvents}`);
  console.log(`    - Hotspot count: ${inspectA.analysis.hotspotCount}`);
  console.log(`    - Diagnostic: ${inspectA.analysis.diagnosticSummary}\n`);
  
  // Step 2: Run B - inspect_trace
  console.log('[3] Inspecting Hunt 1 Run B (patched Map lookup)...');
  const inspectB = await c.call('inspect_trace', { language: 'javascript', source: runB, maxSteps: 5000, timeoutMs: 2500 });
  console.log(`    - Total events: ${inspectB.analysis.totalEvents}`);
  console.log(`    - Hotspot count: ${inspectB.analysis.hotspotCount}`);
  console.log(`    - Diagnostic: ${inspectB.analysis.diagnosticSummary}\n`);
  
  // Step 3: compare_traces
  console.log('[4] Comparing Run A vs Run B...');
  const compare = await c.call('compare_traces', {
    before: { language: 'javascript', source: runA },
    after: { language: 'javascript', source: runB }
  });
  console.log(`    - Step delta: ${compare.diff.stepDelta}`);
  console.log(`    - Hotspot delta: ${compare.diff.hotspotDelta}`);
  console.log(`    - Summary: ${compare.diff.summary}\n`);
  
  // Verify the core requirement: hotspotDelta < 0
  if (compare.diff.hotspotDelta < 0) {
    console.log('✓ VERIFIED: hotspotDelta < 0 (Run B has fewer hotspots)\n');
  } else {
    console.log('✗ FAILED: hotspotDelta should be < 0\n');
  }
  
  // Step 4: export_bugfix_spec
  console.log('[5] Generating bugfix spec for Run A...');
  const bugfix = await c.call('export_bugfix_spec', { language: 'javascript', source: runA, featureSlug: 'cart-n-plus-one' });
  console.log('    - Bugfix spec generated');
  console.log('    - Contains "Current Behavior":', bugfix.markdown.includes('Current Behavior'));
  console.log('    - Contains "Expected Behavior":', bugfix.markdown.includes('Expected Behavior'));
  console.log('    - Contains "SHALL CONTINUE TO":', bugfix.markdown.includes('SHALL CONTINUE TO'));
  
  // Show a snippet
  console.log('\n--- Bugfix Spec Snippet ---');
  console.log(bugfix.markdown.slice(0, 800) + '...\n');
  
  c.close();
  
  console.log('=== Live MCP loop test complete ===');
  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});