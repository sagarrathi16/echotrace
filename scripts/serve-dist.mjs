#!/usr/bin/env node
/**
 * Static server for apps/web/dist that applies the same `_headers` file Cloudflare Pages reads.
 * Used by Playwright (playwright.config.ts), so the end-to-end suite runs under the shipped CSP.
 * Usage: node scripts/serve-dist.mjs   (PORT defaults to 4173, host 127.0.0.1)
 */
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'apps', 'web', 'dist');
const port = Number(process.env.PORT ?? 4173);

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
};

/** Parse Cloudflare `_headers`: an unindented path pattern, then indented `Name: value` lines. `*` is a wildcard. */
function parseHeaders(text) {
  const rules = [];
  for (const raw of text.split(/\r?\n/)) {
    if (raw.trim() === '' || raw.trim().startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      const pattern = raw.trim();
      const source = '^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$';
      rules.push({ pattern, regex: new RegExp(source), headers: [] });
    } else if (rules.length > 0) {
      const line = raw.trim();
      const colon = line.indexOf(':');
      if (colon > 0) rules[rules.length - 1].headers.push([line.slice(0, colon).trim(), line.slice(colon + 1).trim()]);
    }
  }
  return rules;
}

if (!existsSync(join(root, 'index.html'))) {
  process.stderr.write(`[serve-dist] ${root} has no index.html. Run "npm run build" first.\n`);
  process.exit(1);
}
const headerFile = join(root, '_headers');
const rules = existsSync(headerFile) ? parseHeaders(await readFile(headerFile, 'utf8')) : [];

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let pathname = decodeURIComponent(url.pathname);
    const requestPath = pathname;
    if (pathname.endsWith('/')) pathname += 'index.html';
    const file = resolve(root, '.' + pathname);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }
    let body;
    try {
      body = await readFile(file);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    const headers = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' };
    // Like Cloudflare, join the values of a header set by several matching rules with ", ".
    for (const rule of rules) {
      if (!rule.regex.test(requestPath)) continue;
      for (const [name, value] of rule.headers) {
        const key = name.toLowerCase();
        headers[key] = headers[key] ? `${headers[key]}, ${value}` : value;
      }
    }
    res.writeHead(200, headers).end(body);
  } catch (err) {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' }).end(String(err));
  }
});

server.listen(port, '127.0.0.1', () => {
  process.stdout.write(`[serve-dist] http://127.0.0.1:${port} serving ${root} with ${rules.length} header rule(s)\n`);
});
