import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ACOUSTIC_BUG_HUNTS,
  HUNT1_RUN_A_SOURCE,
  HUNT1_RUN_B_SOURCE,
  HUNT2_PYTHON_SPIRAL_SOURCE,
  HUNT3_CPUPROFILE_JSON,
  checkAriaInvariants,
  parseCpuProfile,
  sonifyAnalysis,
} from '@echotrace/core';
import { describe, expect, it } from 'vitest';
import { run } from './helpers';

const repoRoot = join(__dirname, '..', '..', '..');
const fixture = readFileSync(join(__dirname, 'fixtures', 'slow-checkout.cpuprofile'), 'utf8');
const lf = (s: string): string => s.replace(/\r\n/g, '\n');

describe('Acoustic Bug Hunts (REQ-01.4)', () => {
  it('ships exactly 3 hunts in order: JS N+1 A/B, Python spiral, real .cpuprofile', () => {
    expect(ACOUSTIC_BUG_HUNTS.map((h) => h.number)).toEqual([1, 2, 3]);
    expect(ACOUSTIC_BUG_HUNTS.map((h) => h.id)).toEqual(['hunt1', 'hunt2', 'hunt3']);
    expect(ACOUSTIC_BUG_HUNTS.map((h) => h.kind)).toEqual(['code', 'code', 'profile']);
    expect(ACOUSTIC_BUG_HUNTS.map((h) => h.language)).toEqual(['javascript', 'python', 'cpuprofile']);
    expect(Object.isFrozen(ACOUSTIC_BUG_HUNTS)).toBe(true);
    const [h1, h2, h3] = ACOUSTIC_BUG_HUNTS;
    expect(h1!.source).toBe(HUNT1_RUN_A_SOURCE);
    expect(h1!.patchedSource).toBe(HUNT1_RUN_B_SOURCE);
    expect(h2!.source).toBe(HUNT2_PYTHON_SPIRAL_SOURCE);
    expect(h3!.source).toBe(HUNT3_CPUPROFILE_JSON);
    for (const h of ACOUSTIC_BUG_HUNTS) expect(h.brief.length).toBeGreaterThan(20);
  });

  it('contains editable code or raw profile data and zero pre-baked trace trees', () => {
    for (const h of ACOUSTIC_BUG_HUNTS) {
      for (const text of [h.source, h.patchedSource ?? '']) {
        expect(text).not.toContain('rootNodes');
        expect(text).not.toContain('hotspotFrames');
        expect(text).not.toContain('"isHotspot"');
        expect(text).not.toContain('diagnosticSummary');
      }
    }
    expect(HUNT2_PYTHON_SPIRAL_SOURCE).toContain('def loop');
  });

  it('Hunt 1 is traced for real: Run A is an N+1 hotspot and Run B is clean', async () => {
    const a = (await run(HUNT1_RUN_A_SOURCE)).analysis;
    const b = (await run(HUNT1_RUN_B_SOURCE)).analysis;
    expect(a.hotspotFrames.map((n) => n.name)).toContain('findProduct');
    expect(b.hotspotCount).toBe(0);
    expect(b.totalEvents).toBeLessThan(a.totalEvents);
  });
});

describe('Hunt 3: generated real V8 profile (no fs in core)', () => {
  it('HUNT3_CPUPROFILE_JSON matches the fixture byte for byte (drift test)', () => {
    expect(HUNT3_CPUPROFILE_JSON).toBe(lf(fixture));
  });

  it('the generator reports no drift (npm run gen:presets -- --check)', () => {
    const res = spawnSync(process.execPath, [join(repoRoot, 'scripts', 'gen-hunt3.mjs'), '--check'], { encoding: 'utf8' });
    expect(res.stderr).toBe('');
    expect(res.status).toBe(0);
  });

  it('parses without file access, flags findProduct and sonifies with real lines', () => {
    const r = parseCpuProfile(HUNT3_CPUPROFILE_JSON);
    expect(r.hotspotFrames.map((n) => n.name)).toContain('findProduct');
    expect(r.diagnosticSummary).toMatch(/^Profiled \d+ samples/);
    expect(checkAriaInvariants(r.rootNodes).valid).toBe(true);
    const schedule = sonifyAnalysis(r);
    expect(schedule.cues.some((c) => c.timbre === 'sawtooth' && !c.isHaltChime)).toBe(true);
    for (const cue of schedule.cues) expect(cue.line).toBeGreaterThanOrEqual(1);
  });
});
