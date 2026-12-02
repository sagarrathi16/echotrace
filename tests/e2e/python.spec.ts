import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, pyodideState, restarts, runTrace, summary, trackExternalRequests } from './helpers';

async function selectPython(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('#language-select').selectOption('python');
}

test.describe('Pyodide sys.settrace Worker (FALSIFY-01b, live CDN)', () => {
  test('warms in the background without blocking the UI and reaches Ready', async ({ page }) => {
    await openApp(page);
    const pill = page.getByTestId('pyodide-pill');
    await expect(pill).toContainText('Python Engine:');
    // JS tracing works immediately, even while Pyodide is still warming.
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
    const state = await pyodideState(page);
    test.info().annotations.push({ type: 'pyodide-state', description: state });
    expect(state).toBe('ready');
    await expect(pill).toHaveText('Python Engine: Ready');
  });

  test('def loop(n): return loop(n+1) halts at <= 5000 steps within 2500 ms', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    await choosePreset(page, PRESET.hunt2);
    const wall = await runTrace(page);
    const s = await summary(page);
    expect(s.halted).toBe(true);
    expect(s.events).toBeLessThanOrEqual(5000);
    expect(s.text).toContain('TraceLimitExceeded');
    expect(wall).toBeLessThan(2500);
    await expect(page.getByTestId('run-status')).toHaveAttribute('data-watchdog', 'false');
    test.info().annotations.push({ type: 'python-spiral', description: `${s.text} wall=${wall}ms events=${s.events}` });
  });

  test('while True: pass halts cleanly', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    await selectPython(page);
    await page.locator('#code-input').fill('while True:\n    pass\n');
    const wall = await runTrace(page);
    const s = await summary(page);
    expect(s.halted).toBe(true);
    expect(s.events).toBeLessThanOrEqual(5000);
    expect(wall).toBeLessThan(2500);
  });

  test('except Exception cannot swallow the halt', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    await selectPython(page);
    await page.locator('#code-input').fill('while True:\n    try:\n        x = 1\n    except Exception:\n        pass\n');
    await runTrace(page);
    expect((await summary(page)).halted).toBe(true);
  });

  test('traces a healthy Python function and records loop ticks', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    await selectPython(page);
    await page.locator('#code-input').fill('def total(values):\n    s = 0\n    for v in values:\n        s += v\n    return s\n\ntotal([1, 2, 3, 4])\n');
    await runTrace(page);
    const s = await summary(page);
    expect(s.halted).toBe(false);
    await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'total' }).first()).toBeVisible();
  });

  test('urllib, http, socket, js, pyodide_js and pyodide.http are blocked, with 0 outbound requests', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    const external = trackExternalRequests(page);
    await selectPython(page);
    await page.locator('#code-input').fill(`import importlib
results = []
for name in ['urllib.request', 'http.client', 'socket', 'js', 'pyodide_js', 'pyodide.http']:
    for how in ('import', 'importlib'):
        try:
            if how == 'import':
                __import__(name)
            else:
                importlib.import_module(name)
            results.append(name + '/' + how + ':IMPORTED')
        except ImportError:
            results.append(name + '/' + how + ':blocked')
raise RuntimeError(','.join(results))
`);
    await runTrace(page);
    const err = (await page.getByTestId('user-error').textContent()) ?? '';
    expect(err).not.toContain('IMPORTED');
    for (const name of ['urllib.request', 'http.client', 'socket', 'js', 'pyodide_js', 'pyodide.http']) {
      expect(err).toContain(`${name}/import:blocked`);
      expect(err).toContain(`${name}/importlib:blocked`);
    }
    await page.waitForTimeout(500);
    expect(external.urls).toEqual([]);
  });

  test('native busy work (no trace events) is killed by the watchdog; Python re-warms and works again', async ({ page }) => {
    await openApp(page);
    expect(await pyodideState(page)).toBe('ready');
    await selectPython(page);
    await page.locator('#code-input').fill('sum(range(10**10))\n');
    const wall = await runTrace(page, 30_000);
    expect(wall).toBeGreaterThanOrEqual(2400);
    expect(wall).toBeLessThan(5000);
    await expect(page.getByTestId('run-status')).toHaveAttribute('data-watchdog', 'true');
    expect(await restarts(page)).toBe(1);
    expect((await summary(page)).halted).toBe(true);

    expect(await pyodideState(page, 90_000)).toBe('ready');
    await page.locator('#code-input').fill('def f():\n    return 1\nf()\n');
    await runTrace(page);
    await expect(page.getByTestId('run-status')).toHaveAttribute('data-watchdog', 'false');
    expect((await summary(page)).halted).toBe(false);
  });
});

test.describe('Python Engine: Offline fallback', () => {
  test('when the CDN is unreachable the pill says Offline and JS/TS tracing stays 100% live', async ({ page }) => {
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await openApp(page);
    expect(await pyodideState(page)).toBe('offline');
    await expect(page.getByTestId('pyodide-pill')).toHaveText('Python Engine: Offline (JS/TS + .cpuprofile Active)');
    await expect(page.locator('#language-select option[value="python"]')).toBeDisabled();
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
  });
});
