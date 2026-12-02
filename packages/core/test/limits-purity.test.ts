import { DEFAULT_TRACE_LIMITS, MAX_PROFILE_BYTES, MAX_TREE_NODES } from '@echotrace/core';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const srcDir = join(__dirname, '..', 'src');

/** Source text with comment lines removed (docs may mention the forbidden names). */
function codeOf(file: string): string {
  return readFileSync(join(srcDir, file), 'utf8')
    .split('\n')
    .filter((l) => {
      const t = l.trim();
      return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('/*');
    })
    .join('\n');
}

describe('TraceLimits (T1.1)', () => {
  it('ships the exact documented limits and is frozen', () => {
    expect(DEFAULT_TRACE_LIMITS).toEqual({
      maxSourceBytes: 131_072,
      maxProfileBytes: 5_242_880,
      maxTreeNodes: 5_000,
      maxSteps: 5_000,
      timeoutMs: 2_500,
      hotspotLoopThreshold: 8,
    });
    expect(Object.isFrozen(DEFAULT_TRACE_LIMITS)).toBe(true);
    expect(MAX_PROFILE_BYTES).toBe(DEFAULT_TRACE_LIMITS.maxProfileBytes);
    expect(MAX_TREE_NODES).toBe(DEFAULT_TRACE_LIMITS.maxTreeNodes);
  });
});

describe('core purity: zero DOM, zero Node APIs, zero eval', () => {
  const files = readdirSync(srcDir).filter((f) => f.endsWith('.ts'));

  it('scans every core source file', () => {
    expect(files).toEqual(expect.arrayContaining(['types.ts', 'instrumentor.ts', 'importers.ts', 'presets.ts', 'sonifier.ts', 'analyzer.ts']));
  });

  for (const file of files) {
    // The generated profile constant is a JSON string, not code.
    if (file === 'hunt3-cpuprofile.ts') continue;
    it(`${file} touches no DOM, Node, or dynamic-code API`, () => {
      const code = codeOf(file);
      expect(code, 'DOM').not.toMatch(/\b(window|document|navigator|localStorage|sessionStorage|AudioContext|OfflineAudioContext|HTMLElement)\b/);
      expect(code, 'Node').not.toMatch(/['"`]node:[a-z]|\brequire\s*\(|\bprocess\.|\b__dirname\b|from\s+['"](fs|path|os|child_process)['"]/);
      expect(code, 'eval').not.toMatch(/\beval\s*\(|new\s+Function\s*\(/);
    });
  }
});
