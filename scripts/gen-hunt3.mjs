#!/usr/bin/env node
/**
 * Generates packages/core/src/hunt3-cpuprofile.ts from the real V8 profile fixture so that
 * @echotrace/core can ship Hunt 3 without importing Node `fs` (core stays zero-Node).
 *
 *   npm run gen:presets            write the file
 *   npm run gen:presets -- --check exit 1 when the committed file has drifted from the fixture
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const fixturePath = join(root, 'packages', 'core', 'test', 'fixtures', 'slow-checkout.cpuprofile');
const outPath = join(root, 'packages', 'core', 'src', 'hunt3-cpuprofile.ts');

const raw = readFileSync(fixturePath, 'utf8').replace(/\r\n/g, '\n');
const parsed = JSON.parse(raw); // strict parse: refuse to embed anything that is not valid JSON
if (!parsed || !Array.isArray(parsed.nodes) || parsed.nodes.length === 0) {
  console.error('[gen-hunt3] fixture is not a V8 .cpuprofile (missing "nodes")');
  process.exit(1);
}

const output = `/* eslint-disable */
// GENERATED FILE. Do not edit by hand.
// Source: packages/core/test/fixtures/slow-checkout.cpuprofile
// Regenerate with: npm run gen:presets
//
// A real V8 \`node --cpu-prof\` profile of a slow checkout (findProduct dominates). It is embedded as a
// string so @echotrace/core needs no filesystem access; it is parsed by parseCpuProfile() at run time.

export const HUNT3_CPUPROFILE_JSON: string = ${JSON.stringify(raw)};
`;

if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(outPath, 'utf8').replace(/\r\n/g, '\n');
  } catch {
    // missing file counts as drift
  }
  if (current !== output) {
    console.error('[gen-hunt3] hunt3-cpuprofile.ts is out of date. Run: npm run gen:presets');
    process.exit(1);
  }
  console.log('[gen-hunt3] hunt3-cpuprofile.ts is up to date');
} else {
  writeFileSync(outPath, output, 'utf8');
  console.log(`[gen-hunt3] wrote ${outPath} (${raw.length} chars, ${parsed.nodes.length} nodes)`);
}
