import { HUNT3_CPUPROFILE_JSON, parseCpuProfile } from '@echotrace/core';
import { describe, expect, it } from 'vitest';
import { PRESETS } from '../src/presets';

describe('app presets', () => {
  it('exposes all 3 Acoustic Bug Hunts (Hunt 1 as Run A and Run B) first, in order', () => {
    expect(PRESETS.slice(0, 4).map((p) => p.id)).toEqual(['hunt1-a', 'hunt1-b', 'hunt2', 'hunt3']);
    expect(PRESETS.map((p) => p.id)).toEqual(expect.arrayContaining(['ts', 'stress-loop', 'stress-regex']));
    expect(new Set(PRESETS.map((p) => p.id)).size).toBe(PRESETS.length);
  });

  it('has a deep-calls program whose nested calls make the pitch climb (the Hear the climb button)', () => {
    const deep = PRESETS.find((p) => p.id === 'deep-calls')!;
    expect(deep.language).toBe('javascript');
    expect(deep.source).toContain('dive(7)');
  });

  it('Hunt 3 is real profile data: pretty-printed JSON that parses to the same trace as the core constant', () => {
    const hunt3 = PRESETS.find((p) => p.id === 'hunt3')!;
    expect(hunt3.language).toBe('cpuprofile');
    expect(hunt3.label).toBe('Hunt 3: Real V8 .cpuprofile Slow Checkout Trace');
    expect(hunt3.source.split('\n').length).toBeGreaterThan(50);
    const shown = parseCpuProfile(hunt3.source);
    const original = parseCpuProfile(HUNT3_CPUPROFILE_JSON);
    expect(JSON.stringify(shown)).toBe(JSON.stringify(original));
    expect(shown.hotspotFrames.map((n) => n.name)).toContain('findProduct');
  });

  it('code hunts keep their language and carry no trace tree', () => {
    expect(PRESETS.find((p) => p.id === 'hunt1-a')!.language).toBe('javascript');
    expect(PRESETS.find((p) => p.id === 'hunt2')!.language).toBe('python');
    for (const p of PRESETS) expect(p.source).not.toContain('rootNodes');
  });
});
