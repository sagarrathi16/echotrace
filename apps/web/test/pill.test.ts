import { describe, expect, it } from 'vitest';
import { OFFLINE_LABEL, pillLabel } from '../src/components/PyodideStatusPill';

describe('Pyodide pill label (REQ-02.1)', () => {
  it('shows Warming X% from the stage percentage', () => {
    expect(pillLabel('warming', 0)).toBe('Python Engine: Warming 0%');
    expect(pillLabel('warming', 20)).toBe('Python Engine: Warming 20%');
    expect(pillLabel('warming', 70)).toBe('Python Engine: Warming 70%');
  });

  it('clamps and rounds the percentage and defaults a missing one to 0', () => {
    expect(pillLabel('warming')).toBe('Python Engine: Warming 0%');
    expect(pillLabel('warming', 140)).toBe('Python Engine: Warming 100%');
    expect(pillLabel('warming', -5)).toBe('Python Engine: Warming 0%');
    expect(pillLabel('warming', 33.6)).toBe('Python Engine: Warming 34%');
  });

  it('shows Ready and the exact offline text', () => {
    expect(pillLabel('ready', 100)).toBe('Python Engine: Ready');
    expect(pillLabel('offline')).toBe('Python Engine: Offline (JS/TS + .cpuprofile Active)');
    expect(OFFLINE_LABEL).toBe('Python Engine: Offline (JS/TS + .cpuprofile Active)');
  });
});
