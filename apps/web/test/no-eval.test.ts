import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, '..', 'src');

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? walk(full) : [full];
  });
}

const stripComments = (text: string): string =>
  text
    .split('\n')
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .join('\n');

describe('no eval on the main thread', () => {
  it('eval() and new Function() appear only inside the sandboxed js-tracer Worker', () => {
    for (const file of walk(src).filter((f) => /\.(ts|tsx)$/.test(f))) {
      const rel = relative(src, file).replace(/\\/g, '/');
      const text = stripComments(readFileSync(file, 'utf8'));
      expect(text, rel).not.toMatch(/\beval\s*\(/);
      if (rel !== 'workers/js-tracer.worker.ts') expect(text, rel).not.toMatch(/new\s+Function\s*\(/);
    }
  });
});
