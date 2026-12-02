#!/usr/bin/env node
/**
 * trace-sonifier: newline-delimited JSON-RPC 2.0 over stdio.
 * Contract: stdout carries only JSON-RPC responses (one per line). Messages
 * without an "id" (notifications) never produce stdout bytes. All diagnostics
 * go to stderr.
 */
import { createInterface } from 'node:readline';
import { z } from 'zod';
import { TOOLS, callTool } from './tools.js';

const SERVER_INFO = { name: 'trace-sonifier', version: '1.0.0' } as const;
const SUPPORTED_PROTOCOLS = ['2024-11-05', '2025-03-26', '2025-06-18'];
const DEFAULT_PROTOCOL = '2024-11-05';

type Id = string | number | null;

interface RpcRequest {
    jsonrpc?: unknown;
    id?: Id;
    method?: unknown;
    params?: unknown;
}

function send(message: unknown): void {
    process.stdout.write(`${JSON.stringify(message)}\n`);
}

function reply(id: Id, result: unknown): void {
    send({ jsonrpc: '2.0', id, result });
}

function fail(id: Id, code: number, message: string): void {
    send({ jsonrpc: '2.0', id, error: { code, message } });
}

function listTools(): unknown[] {
    return TOOLS.map((tool) => {
        const schema = z.toJSONSchema(tool.schema, { io: 'input', unrepresentable: 'any' }) as Record<string, unknown>;
        // MCP clients require a top-level object schema; union inputs serialize as bare `anyOf`.
        if (schema['type'] === undefined) schema['type'] = 'object';
        return { name: tool.name, description: tool.description, inputSchema: schema };
    });
}

async function handle(line: string): Promise<void> {
    let msg: RpcRequest;
    try {
        msg = JSON.parse(line) as RpcRequest;
    } catch {
        fail(null, -32700, 'Parse error');
        return;
    }
    if (typeof msg !== 'object' || msg === null || Array.isArray(msg)) {
        fail(null, -32600, 'Invalid Request');
        return;
    }
    const hasId = Object.prototype.hasOwnProperty.call(msg, 'id');
    if (!hasId) return; // notification: never write to stdout
    const id = (msg.id ?? null) as Id;
    if (typeof msg.method !== 'string') {
        fail(id, -32600, 'Invalid Request: missing method');
        return;
    }
    const params = (typeof msg.params === 'object' && msg.params !== null ? msg.params : {}) as Record<string, unknown>;

    switch (msg.method) {
        case 'initialize': {
            const requested = typeof params['protocolVersion'] === 'string' ? params['protocolVersion'] : DEFAULT_PROTOCOL;
            reply(id, {
                protocolVersion: SUPPORTED_PROTOCOLS.includes(requested) ? requested : DEFAULT_PROTOCOL,
                capabilities: { tools: {} },
                serverInfo: SERVER_INFO,
            });
            return;
        }
        case 'ping':
            reply(id, {});
            return;
        case 'tools/list':
            reply(id, { tools: listTools() });
            return;
        case 'tools/call': {
            const name = params['name'];
            if (typeof name !== 'string') {
                fail(id, -32602, 'Invalid params: "name" is required');
                return;
            }
            const result = await callTool(name, params['arguments']);
            if (result === null) {
                fail(id, -32602, `Unknown tool: ${name}`);
                return;
            }
            reply(id, result);
            return;
        }
        default:
            fail(id, -32601, `Method not found: ${msg.method}`);
    }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
let queue: Promise<void> = Promise.resolve();
rl.on('line', (line) => {
    const trimmed = line.trim();
    if (trimmed.length === 0) return;
    queue = queue.then(() =>
        handle(trimmed).catch((err: unknown) => {
            process.stderr.write(`[trace-sonifier] unhandled error: ${(err as Error).stack ?? String(err)}\n`);
        }),
    );
});
rl.on('close', () => {
    void queue.then(() => process.exit(0));
});
process.on('uncaughtException', (err) => {
    process.stderr.write(`[trace-sonifier] uncaughtException: ${err.stack ?? String(err)}\n`);
});
