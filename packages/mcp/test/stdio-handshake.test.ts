import { HUNT1_RUN_A_SOURCE, HUNT1_RUN_B_SOURCE } from '@echotrace/core';
import type { ChildProcessWithoutNullStreams } from 'node:child_process';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const entry = join(here, '..', 'dist', 'index.js');
const slowCheckoutProfile = readFileSync(join(here, '..', '..', 'core', 'test', 'fixtures', 'slow-checkout.cpuprofile'), 'utf8');

interface Rpc {
  jsonrpc: string;
  id: number | string | null;
  result?: any;
  error?: { code: number; message: string };
}

class Client {
  readonly proc: ChildProcessWithoutNullStreams;
  stdoutBytes = 0;
  stderr = '';
  private buffer = '';
  private waiters = new Map<number | string | null, (m: Rpc) => void>();
  private nextId = 1;

  constructor() {
    this.proc = spawn(process.execPath, [entry], { stdio: ['pipe', 'pipe', 'pipe'] });
    this.proc.stdout.setEncoding('utf8');
    this.proc.stdout.on('data', (chunk: string) => {
      this.stdoutBytes += Buffer.byteLength(chunk);
      this.buffer += chunk;
      let idx: number;
      while ((idx = this.buffer.indexOf('\n')) >= 0) {
        const line = this.buffer.slice(0, idx);
        this.buffer = this.buffer.slice(idx + 1);
        const msg = JSON.parse(line) as Rpc; // throws (fails the test) if stdout is not pure JSON lines
        this.waiters.get(msg.id)?.(msg);
        this.waiters.delete(msg.id);
      }
    });
    this.proc.stderr.setEncoding('utf8');
    this.proc.stderr.on('data', (c: string) => (this.stderr += c));
  }

  request(method: string, params?: unknown, id: number | string = this.nextId++): Promise<Rpc> {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), 20_000);
      this.waiters.set(id, (m) => {
        clearTimeout(timer);
        resolve(m);
      });
      this.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
    });
  }

  notify(method: string, params?: unknown): void {
    this.proc.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);
  }

  raw(line: string): void {
    this.proc.stdin.write(`${line}\n`);
  }

  async call(name: string, args: unknown): Promise<{ isError: boolean; text: string; json: any }> {
    const res = await this.request('tools/call', { name, arguments: args });
    expect(res.error).toBeUndefined();
    const text = res.result.content[0].text as string;
    let json: any = null;
    try {
      json = JSON.parse(text);
    } catch {
      /* error results are plain text */
    }
    return { isError: res.result.isError, text, json };
  }

  close(): void {
    this.proc.stdin.end();
    this.proc.kill();
  }
}

describe('trace-sonifier stdio MCP', () => {
  let c: Client;

  beforeAll(() => {
    expect(existsSync(entry), `build packages first: ${entry}`).toBe(true);
    c = new Client();
  });
  afterAll(() => c.close());

  it('initialize returns protocolVersion, capabilities and serverInfo', async () => {
    const res = await c.request('initialize', {
      protocolVersion: '2024-11-05',
      capabilities: {},
      clientInfo: { name: 'vitest', version: '0' },
    });
    expect(res.jsonrpc).toBe('2.0');
    expect(res.result.protocolVersion).toBe('2024-11-05');
    expect(res.result.capabilities).toHaveProperty('tools');
    expect(res.result.serverInfo).toEqual({ name: 'trace-sonifier', version: '1.0.0' });
  });

  it('writes 0 stdout bytes for notifications/initialized and other notifications', async () => {
    const before = c.stdoutBytes;
    c.notify('notifications/initialized');
    c.notify('notifications/cancelled', { requestId: 99 });
    await new Promise((r) => setTimeout(r, 400));
    expect(c.stdoutBytes).toBe(before);
    const ping = await c.request('ping');
    expect(ping.result).toEqual({});
  });

  it('lists exactly the 5 tools with object input schemas', async () => {
    const res = await c.request('tools/list');
    const tools = res.result.tools as Array<{ name: string; inputSchema: { type: string } }>;
    expect(tools.map((t) => t.name).sort()).toEqual(
      ['check_aria_invariants', 'compare_traces', 'export_bugfix_spec', 'inspect_trace', 'sonify_hotspots'],
    );
    for (const t of tools) expect(t.inputSchema.type).toBe('object');
  });

  it('inspect_trace traces real JS and flags the N+1 hotspot', async () => {
    const r = await c.call('inspect_trace', { language: 'javascript', source: HUNT1_RUN_A_SOURCE });
    expect(r.isError).toBe(false);
    expect(r.json.analysis.hotspotCount).toBeGreaterThan(0);
    expect(r.json.analysis.diagnosticSummary).toContain('priceCart');
    expect(r.json.error).toBeNull();
  });

  it('inspect_trace parses a real .cpuprofile', async () => {
    const r = await c.call('inspect_trace', { language: 'cpuprofile', source: slowCheckoutProfile });
    expect(r.isError).toBe(false);
    expect(r.json.analysis.hotspotFrames.map((n: { name: string }) => n.name)).toContain('findProduct');
  });

  it('inspect_trace strips TypeScript types', async () => {
    const r = await c.call('inspect_trace', {
      language: 'typescript',
      source: 'function add(a: number, b: number): number { return a + b; }\nadd(1, 2);',
    });
    expect(r.isError).toBe(false);
    expect(r.json.analysis.rootNodes[0].children[0].name).toBe('add');
  });

  it('sonify_hotspots returns a schedule whose cues carry line + nodeId', async () => {
    const r = await c.call('sonify_hotspots', { language: 'javascript', source: HUNT1_RUN_A_SOURCE });
    expect(r.isError).toBe(false);
    const cues = r.json.schedule.cues as Array<{ line: number; nodeId: string; timbre: string }>;
    expect(cues.length).toBeGreaterThan(0);
    expect(cues.every((q) => q.line >= 1 && q.nodeId.length > 0)).toBe(true);
    expect(cues.some((q) => q.timbre === 'sawtooth')).toBe(true);
  });

  it('check_aria_invariants validates a real tree and flags bad config', async () => {
    const traced = await c.call('inspect_trace', { language: 'javascript', source: HUNT1_RUN_B_SOURCE });
    const tree = traced.json.analysis.rootNodes;
    const ok = await c.call('check_aria_invariants', { tree });
    expect(ok.isError).toBe(false);
    expect(ok.json.valid).toBe(true);
    const bad = await c.call('check_aria_invariants', { tree, livePoliteness: 'assertive', debounceMs: 20, cancelsSpeech: false });
    expect(bad.json.valid).toBe(false);
    expect(bad.json.violations.map((v: { code: string }) => v.code)).toEqual(
      expect.arrayContaining(['ASSERTIVE_LIVE_FORBIDDEN', 'LIVE_DEBOUNCE_TOO_SHORT', 'SPEECH_CANCEL_REQUIRED']),
    );
  });

  it('compare_traces shows fewer steps and hotspots for the patched run', async () => {
    const r = await c.call('compare_traces', {
      before: { language: 'javascript', source: HUNT1_RUN_A_SOURCE },
      after: { language: 'javascript', source: HUNT1_RUN_B_SOURCE },
    });
    expect(r.isError).toBe(false);
    expect(r.json.diff.stepDelta).toBeLessThan(0);
    expect(r.json.diff.hotspotDelta).toBeLessThan(0);
  });

  it('export_bugfix_spec emits the 3-block Kiro bugfix.md', async () => {
    const r = await c.call('export_bugfix_spec', { language: 'javascript', source: HUNT1_RUN_A_SOURCE, featureSlug: 'cart-n-plus-one' });
    expect(r.isError).toBe(false);
    const md = r.json.markdown as string;
    expect(md).toContain('cart-n-plus-one');
    expect(md).toContain('Current Behavior (Defect)');
    expect(md).toContain('Expected Behavior (Correct)');
    expect(md).toContain('Unchanged Behavior (Regression Prevention)');
    expect(md).toContain('SHALL CONTINUE TO');
  });

  it('returns an explicit isError for live python tracing (no faking), and points to stacklog', async () => {
    const r = await c.call('inspect_trace', { language: 'python', source: 'print(1)' });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/not available/);
    expect(r.text).toContain('stacklog');
  });

  it('parses Node, Python and Vitest stack-trace logs and Chrome Trace JSON with the real core importers', async () => {
    const nodeLog = `RangeError: Maximum call stack size exceeded\n${'    at spiral (/app/a.js:2:10)\n'.repeat(12)}    at Object.<anonymous> (/app/a.js:5:1)\n`;
    const node = await c.call('inspect_trace', { language: 'stacklog', source: nodeLog });
    expect(node.isError).toBe(false);
    expect(node.json.analysis.hotspotCount).toBeGreaterThan(0);
    expect(JSON.stringify(node.json.analysis.rootNodes)).toContain('spiral');

    const pyLog = [
      'Traceback (most recent call last):',
      '  File "app.py", line 9, in <module>',
      '    run()',
      ...Array.from({ length: 10 }, () => ['  File "app.py", line 3, in spiral', '    spiral()']).flat(),
      'RecursionError: maximum recursion depth exceeded',
    ].join('\n');
    const py = await c.call('inspect_trace', { language: 'stacklog', source: pyLog });
    expect(py.isError).toBe(false);
    expect(py.json.analysis.hotspotCount).toBeGreaterThan(0);

    const chrome = JSON.stringify({
      traceEvents: [
        { ph: 'X', name: 'checkout', ts: 0, dur: 90_000, pid: 1, tid: 1 },
        { ph: 'X', name: 'findProduct', ts: 1000, dur: 80_000, pid: 1, tid: 1 },
      ],
    });
    const ct = await c.call('inspect_trace', { language: 'chrometrace', source: chrome });
    expect(ct.isError).toBe(false);
    expect(JSON.stringify(ct.json.analysis.rootNodes)).toContain('findProduct');

    const bad = await c.call('inspect_trace', { language: 'stacklog', source: 'just prose, no frames' });
    expect(bad.isError).toBe(true);
    expect(bad.text).toMatch(/No stack frames/);
    const exported = await c.call('export_bugfix_spec', { language: 'stacklog', source: nodeLog });
    expect(exported.isError).toBe(false);
    expect(exported.json.markdown).toContain('SHALL CONTINUE TO');
  });

  it('enforces Zod bounds (oversize code, maxSteps, timeoutMs) without crashing', async () => {
    const big = await c.call('inspect_trace', { language: 'javascript', source: 'x'.repeat(131_073) });
    expect(big.isError).toBe(true);
    expect(big.text).toContain('maxSourceBytes');
    const steps = await c.call('inspect_trace', { language: 'javascript', source: '1', maxSteps: 5001 });
    expect(steps.isError).toBe(true);
    const timeout = await c.call('inspect_trace', { language: 'javascript', source: '1', timeoutMs: 2501 });
    expect(timeout.isError).toBe(true);
    const syntax = await c.call('inspect_trace', { language: 'javascript', source: 'function (' });
    expect(syntax.isError).toBe(true);
    expect(syntax.text).toMatch(/Syntax error/);
  });

  it('halts runaway loops and native (uninstrumented) busy work', async () => {
    const loop = await c.call('inspect_trace', { language: 'javascript', source: 'while (true) {}' });
    expect(loop.json.analysis.haltedByLimit).toBe(true);
    expect(loop.json.analysis.totalEvents).toBeLessThanOrEqual(5000);
    const regex = await c.call('inspect_trace', {
      language: 'javascript',
      source: "/(a+)+$/.test('a'.repeat(40) + 'b');",
      timeoutMs: 200,
    });
    expect(regex.isError).toBe(false);
    expect(regex.json.analysis.haltedByLimit).toBe(true);
  });

  it('serializes the deep call tree of a runaway recursion without overflowing', async () => {
    const r = await c.call('inspect_trace', { language: 'javascript', source: 'function f(n) { return f(n + 1); }\nf(0);' });
    expect(r.isError).toBe(false);
    expect(r.json.analysis.haltedByLimit || r.json.analysis.hasException).toBe(true);
    expect(r.json.analysis.maxDepth).toBeGreaterThan(100);
    const bugfix = await c.call('export_bugfix_spec', { language: 'javascript', source: 'function f(n) { return f(n + 1); }\nf(0);' });
    expect(bugfix.isError).toBe(false);
    expect(bugfix.json.markdown).toContain('SHALL CONTINUE TO');
  });

  it('keeps host Function and process unreachable from sandboxed code', async () => {
    const r = await c.call('inspect_trace', {
      language: 'javascript',
      source: `
        let leaked = 'none';
        try { leaked = typeof this.constructor.constructor('return process')(); } catch (e) { leaked = 'blocked'; }
        try { leaked += '|' + typeof __et.enter.constructor('return process')(); } catch (e) { leaked += '|blocked'; }
        if (typeof process !== 'undefined' || typeof require !== 'undefined') throw new Error('ESCAPED globals');
        if (leaked !== 'blocked|blocked') throw new Error('ESCAPED ' + leaked);
      `,
    });
    expect(r.isError).toBe(false);
    expect(r.json.error).toBeNull();
  });

  it('survives garbage input and reports JSON-RPC errors', async () => {
    c.raw('this is not json');
    await new Promise((r) => setTimeout(r, 200));
    const unknown = await c.request('does/not/exist');
    expect(unknown.error?.code).toBe(-32601);
    const badTool = await c.request('tools/call', { name: 'nope', arguments: {} });
    expect(badTool.error?.code).toBe(-32602);
    const ping = await c.request('ping');
    expect(ping.result).toEqual({});
    expect(c.stderr).not.toMatch(/unhandled|uncaught/i);
  });
});
