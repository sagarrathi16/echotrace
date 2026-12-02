/**
 * The full-window workspace: how it opens and closes, what the page behind it does, and how files and presets from the
 * story page land in it. The demo inside it is covered by the AC-mapped suite.
 */
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PRESET, cpuProfileText, openApp, openLanding, runTrace, seriousAxeViolations, summary, workspace, choosePreset } from './helpers';

const noCdn = async (page: Page): Promise<void> => {
  // Pyodide's warm-up is not what these tests measure; keep them offline and quick.
  await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
};

const insideWorkspace = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.activeElement?.closest('[data-workspace]') !== null && document.activeElement !== document.body);

test.describe('Opening and closing', () => {
  test('opens as a full-window dialog that hides the story page from assistive technology', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('#open-workspace-hero').click();
    const ws = workspace(page);
    await expect(ws).toBeVisible();
    expect(new URL(page.url()).hash).toBe('#workspace');

    const viewport = page.viewportSize()!;
    const box = (await ws.boundingBox())!;
    expect({ x: box.x, y: box.y, w: box.width, h: box.height }).toEqual({ x: 0, y: 0, w: viewport.width, h: viewport.height });

    // the page behind is neither in the accessibility tree nor painted
    await expect(page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' })).toHaveCount(0);
    await expect(page.locator('#hear-button')).toBeHidden();
    await expect(page.locator('html')).toHaveAttribute('data-ws-open', '');
  });

  test('Escape closes it, removes the hash, keeps the scroll position, and returns focus to the button that opened it', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('#try').scrollIntoViewIfNeeded();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
    const before = await page.evaluate(() => window.scrollY);
    await page.locator('#open-workspace').click();
    await expect(workspace(page)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(workspace(page)).toBeHidden();
    expect(new URL(page.url()).hash).toBe('');
    await expect(page.locator('#open-workspace')).toBeFocused();
    await expect(page.locator('html')).not.toHaveAttribute('data-ws-open', '');
    const after = await page.evaluate(() => window.scrollY);
    expect(Math.abs(after - before)).toBeLessThan(40);
  });

  test('the browser Back button closes it and Forward opens it again', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('#open-workspace-hero').click();
    await expect(workspace(page)).toBeVisible();
    await page.goBack();
    await expect(workspace(page)).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' })).toBeVisible();
    await page.goForward();
    await expect(workspace(page)).toBeVisible();
  });

  test('a direct link to /#workspace opens it, and closing it shows the story page without leaving the site', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await page.getByRole('button', { name: 'Close workspace' }).click();
    await expect(workspace(page)).toBeHidden();
    await expect(page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' })).toBeVisible();
    const url = new URL(page.url());
    expect(url.hash).toBe('');
    expect(url.hostname).toBe('127.0.0.1');
  });

  test('keyboard focus stays inside the workspace while tabbing', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('#open-workspace-hero').click();
    await expect(workspace(page)).toBeVisible();
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      expect(await insideWorkspace(page), `Tab press ${i + 1} left the workspace`).toBe(true);
    }
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Shift+Tab');
      expect(await insideWorkspace(page), `Shift+Tab press ${i + 1} left the workspace`).toBe(true);
    }
  });

  test('exactly one Python status pill exists at every moment: in the nav, then in the workspace toolbar', async ({ page }) => {
    await openLanding(page);
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(1);
    await expect(page.locator('.nav-pill [data-testid="pyodide-pill"]')).toBeVisible();
    await page.locator('#open-workspace-hero').click();
    await expect(workspace(page)).toBeVisible();
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(1);
    await expect(workspace(page).getByTestId('pyodide-pill')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(1);
    await expect(page.locator('.nav-pill [data-testid="pyodide-pill"]')).toBeVisible();
  });
});

test.describe('Files and stories from the story page', () => {
  test('"Upload a file" in the hero and in the Try-it section opens the workspace with the profile imported', async ({ page }) => {
    await noCdn(page);
    for (const testId of ['hero-file-input', 'launch-file-input']) {
      await openLanding(page);
      await page.getByTestId(testId).setInputFiles({ name: 'slow-checkout.cpuprofile', mimeType: 'application/json', buffer: Buffer.from(cpuProfileText(60, 4000)) });
      await expect(workspace(page)).toBeVisible();
      await expect(page.getByTestId('import-status')).toContainText('Imported slow-checkout.cpuprofile');
      expect((await summary(page)).hotspots).toBeGreaterThan(0);
      await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'findProduct' }).first()).toBeVisible();
    }
  });

  test('a file over 5 MiB opens the workspace with an accessible alert, and nothing is read', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.getByTestId('hero-file-input').setInputFiles({ name: 'huge.cpuprofile', mimeType: 'application/json', buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 32) });
    await expect(workspace(page)).toBeVisible();
    const alert = page.getByRole('alert').filter({ hasText: 'Import failed' });
    await expect(alert).toBeVisible();
    await expect(page.getByTestId('import-status')).toHaveText('');
  });

  test('pasting a stack-trace log on the story page opens the workspace with it analysed', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData('text/plain', 'RangeError: Maximum call stack size exceeded\n' + '    at spiral (/app/a.js:2:10)\n'.repeat(12) + '    at Object.<anonymous> (/app/a.js:5:1)\n');
      document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(workspace(page)).toBeVisible();
    await expect(page.getByTestId('import-status')).toContainText('Imported pasted text');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
  });

  test('dropping a file anywhere on the story page opens the workspace with it analysed', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.items.add(new File([text], 'dropped.cpuprofile', { type: 'application/json' }));
      window.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }));
      window.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
    }, cpuProfileText(60, 4000));
    await expect(workspace(page)).toBeVisible();
    await expect(page.getByTestId('import-status')).toContainText('Imported dropped.cpuprofile');
  });

  test('a story card in the Try-it section opens the workspace with that bug hunt selected', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('.launch .story-card', { hasText: 'The runaway loop' }).click();
    await expect(workspace(page)).toBeVisible();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt2);
    await expect(page.getByRole('button', { name: /The runaway loop/ })).toHaveAttribute('aria-pressed', 'true');
  });

  test('work survives closing and reopening: the trace, the choice of bug hunt and the toggles are still there', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const before = await summary(page);
    await page.locator('#mute-toggle').click();
    await page.getByRole('button', { name: 'Close workspace' }).click();
    await expect(workspace(page)).toBeHidden();

    await page.locator('#open-workspace-hero').click();
    await expect(workspace(page)).toBeVisible();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1A);
    expect((await summary(page)).text).toBe(before.text);
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('Keyboard shortcuts belong to the workspace', () => {
  test('B, S and M do nothing on the story page and work inside the workspace', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.locator('h1').click();
    for (const key of ['b', 's', 'm']) await page.keyboard.press(key);
    await page.locator('#open-workspace-hero').click();
    await expect(workspace(page)).toBeVisible();
    for (const id of ['#eyes-free-toggle', '#speech-toggle', '#mute-toggle']) await expect(page.locator(id)).toHaveAttribute('aria-pressed', 'false');

    await page.locator('.ws-title').click();
    await page.keyboard.press('m');
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('b');
    await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-pressed', 'true');
  });
});

test.describe('Layout and accessibility of the workspace', () => {
  test('desktop: the controls sit on the left and the radar, flame view and results on the right, with no page scroll behind', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    const left = (await page.locator('.ws-left').boundingBox())!;
    const right = (await page.locator('.ws-right').boundingBox())!;
    expect(left.x).toBeLessThan(right.x);
    expect(Math.abs(left.y - right.y)).toBeLessThan(4);
    expect(left.width).toBeGreaterThan(400);
    expect(right.width).toBeGreaterThan(left.width);
    // the toolbar fits on one row at this width: the close button is level with the toggles
    const toggle = (await page.locator('#eyes-free-toggle').boundingBox())!;
    const close = (await page.getByRole('button', { name: 'Close workspace' }).boundingBox())!;
    expect(Math.abs(toggle.y - close.y)).toBeLessThan(6);
    // nothing scrolls sideways
    expect(await page.evaluate(() => document.querySelector('.ws-body')!.scrollWidth - document.querySelector('.ws-body')!.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('phone: one column, nothing scrolls sideways, and the close button stays on screen', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const left = (await page.locator('.ws-left').boundingBox())!;
    const right = (await page.locator('.ws-right').boundingBox())!;
    expect(right.y).toBeGreaterThan(left.y + left.height - 4);
    expect(await page.evaluate(() => document.querySelector('.ws-body')!.scrollWidth - document.querySelector('.ws-body')!.clientWidth)).toBeLessThanOrEqual(0);
    const close = (await page.getByRole('button', { name: 'Close workspace' }).boundingBox())!;
    expect(close.x + close.width).toBeLessThanOrEqual(390);
    expect(close.y).toBeGreaterThanOrEqual(0);
  });

  test('0 critical or serious axe violations in the opened workspace, traced, at desktop and phone width', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const found: string[] = [];
    found.push(...(await seriousAxeViolations(page, 'workspace-desktop-empty')));
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    found.push(...(await seriousAxeViolations(page, 'workspace-desktop-traced')));
    await page.setViewportSize({ width: 390, height: 844 });
    found.push(...(await seriousAxeViolations(page, 'workspace-phone-traced')));
    expect(found).toEqual([]);
  });
});
