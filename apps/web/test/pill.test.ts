import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { OFFLINE_LABEL, PyodideStatusPill, pillLabel } from '../src/components/PyodideStatusPill';

describe('Pyodide pill live region (REQ-02.1, REQ-04.2)', () => {
  const html = (props: Parameters<typeof PyodideStatusPill>[0]): string => renderToStaticMarkup(createElement(PyodideStatusPill, props));

  it('reads the state word only, so warm-up stages are not announced one by one', () => {
    const warming = html({ state: 'warming', progressPct: 20 });
    expect(warming).toContain('<span role="status" aria-live="polite">Python Engine: Warming</span>');
    expect(warming).toContain('<span aria-hidden="true"> 20%</span>');
    // The same live text at every stage: a stage change is not a live-region change.
    expect(html({ state: 'warming', progressPct: 70 })).toContain('<span role="status" aria-live="polite">Python Engine: Warming</span>');
  });

  it('reads Ready and Offline in full', () => {
    expect(html({ state: 'ready' })).toContain('<span role="status" aria-live="polite">Python Engine: Ready</span>');
    expect(html({ state: 'offline' })).toContain(`<span role="status" aria-live="polite">${OFFLINE_LABEL}</span>`);
    expect(html({ state: 'ready' })).not.toContain('aria-hidden');
  });
});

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
