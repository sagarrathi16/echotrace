/**
 * The full-window workspace: how it opens and closes, what the page behind it does, and how files and presets from the
 * story page land in it. The demo inside it is covered by the AC-mapped suite.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, cpuProfileText, openApp, openLanding, runTrace, seriousAxeViolations, summary, workspace } from './helpers';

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
    await page.locator('#open-workspace').click();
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
    await page.locator('#open-workspace').click();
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
    await page.locator('#open-workspace').click();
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

  test('the Python engine status lives only in the workspace toolbar, never in the navbar', async ({ page }) => {
    await openLanding(page);
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(0);
    await expect(page.getByRole('banner').getByTestId('pyodide-pill')).toHaveCount(0);
    await page.locator('#open-workspace').click();
    await expect(workspace(page)).toBeVisible();
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(1);
    await expect(workspace(page).getByTestId('pyodide-pill')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(workspace(page)).toBeHidden();
    await expect(page.getByTestId('pyodide-pill')).toHaveCount(0);
  });
});

test.describe('Files and stories from the story page', () => {
  test('"Upload a file" in the Try-it section opens the workspace with the profile imported', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.getByTestId('launch-file-input').setInputFiles({ name: 'slow-checkout.cpuprofile', mimeType: 'application/json', buffer: Buffer.from(cpuProfileText(60, 4000)) });
    await expect(workspace(page)).toBeVisible();
    await expect(page.getByTestId('import-status')).toContainText('Imported slow-checkout.cpuprofile');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
    await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'findProduct' }).first()).toBeVisible();
  });

  test('a file over 5 MiB opens the workspace with an accessible alert, and nothing is read', async ({ page }) => {
    await noCdn(page);
    await openLanding(page);
    await page.getByTestId('launch-file-input').setInputFiles({ name: 'huge.cpuprofile', mimeType: 'application/json', buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 32) });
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

    await page.locator('#open-workspace').click();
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
    await page.locator('#open-workspace').click();
    await expect(workspace(page)).toBeVisible();
    for (const id of ['#eyes-free-toggle', '#speech-toggle', '#mute-toggle']) await expect(page.locator(id)).toHaveAttribute('aria-pressed', 'false');

    await page.locator('.ws-title').click();
    await page.keyboard.press('m');
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('b');
    await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-pressed', 'true');
  });
});

const box = async (page: Page, selector: string) => (await page.locator(selector).first().boundingBox())!;

test.describe('Dashboard layout', () => {
  test('desktop: header across the top, sidebar on the left, and a canvas that scrolls on its own', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    const head = await box(page, '.ws-head');
    const side = await box(page, '.ws-side');
    const main = await box(page, '.ws-main');
    expect(head.x).toBe(0);
    expect(head.width).toBe(1440);
    expect(side.x).toBe(0);
    expect(side.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    expect(side.width).toBeGreaterThan(200);
    expect(side.width).toBeLessThan(300);
    expect(main.x).toBeGreaterThanOrEqual(side.x + side.width - 1);

    // the four actions and Close sit in the header, on one row
    const run = await box(page, '#run-button');
    const close = (await page.getByRole('button', { name: 'Close workspace' }).boundingBox())!;
    expect(run.y).toBeGreaterThanOrEqual(head.y);
    expect(run.y + run.height).toBeLessThanOrEqual(head.y + head.height);
    expect(Math.abs(run.y - close.y)).toBeLessThan(6);

    // scrolling moves the canvas only: the header, sidebar and the page behind stay put
    await page.locator('.ws-main').evaluate((el) => el.scrollTo({ top: el.scrollHeight }));
    await expect.poll(() => page.locator('.ws-main').evaluate((el) => el.scrollTop)).toBeGreaterThan(300);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    expect((await box(page, '.ws-head')).y).toBe(head.y);
    expect((await box(page, '#run-button')).y).toBe(run.y);
    expect((await box(page, '.ws-side')).y).toBe(side.y);
  });

  test('desktop: five metric tiles share a row, the program sits beside the file drop, and the code sits beside the sonar', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    const tiles = page.locator('.kpi');
    await expect(tiles).toHaveCount(5);
    const ys = await tiles.evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(1);

    const program = await box(page, '#program-heading >> xpath=ancestor::section');
    const drop = await box(page, '[data-testid="profile-dropzone-panel"]');
    expect(program.x).toBeLessThan(drop.x);
    expect(Math.abs(program.y - drop.y)).toBeLessThan(4);

    const code = await box(page, '#editor-heading >> xpath=ancestor::section');
    const sonar = await box(page, '#sonar-heading >> xpath=ancestor::section');
    expect(code.x).toBeLessThan(sonar.x);
    expect(Math.abs(code.y - sonar.y)).toBeLessThan(4);
    expect(code.width).toBeGreaterThan(sonar.width);
  });

  test('metric tiles stay empty until a run, then repeat the numbers the summary reports', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const tile = (name: string) => page.locator('.kpi', { hasText: name });
    await expect(tile('Steps traced')).toContainText('-');
    await expect(tile('Status')).toContainText('No run yet');

    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const s = await summary(page);
    await expect(tile('Steps traced').locator('strong')).toHaveText(s.events.toLocaleString('en-US'));
    await expect(tile('Hotspots').locator('strong')).toHaveText(String(s.hotspots));
    await expect(tile('Status')).toContainText('Hotspot');

    await choosePreset(page, PRESET.stressLoop);
    await runTrace(page);
    await expect(tile('Status')).toContainText('Halted');
    await expect(tile('Steps traced').locator('strong')).toHaveText('5,000');
  });

  test('the sidebar scrolls the canvas to an area, moves focus there, and follows the scroll position back', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const nav = page.getByRole('navigation', { name: 'Workspace sections' });
    const item = (name: string) => nav.getByRole('button', { name });
    await expect(nav.getByRole('button')).toHaveCount(8);
    await expect(item('Overview')).toHaveAttribute('aria-current', 'true');

    await item('Call tree').click();
    await expect(item('Call tree')).toHaveAttribute('aria-current', 'true');
    await expect(item('Overview')).not.toHaveAttribute('aria-current', 'true');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('ws-tree');
    await expect.poll(() => page.locator('.ws-main').evaluate((el) => el.scrollTop)).toBeGreaterThan(400);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    // the area lands at the top of the canvas, not under the header (the scroll is smooth, so wait for it to settle)
    await expect.poll(async () => (await box(page, '#ws-tree')).y - (await box(page, '.ws-main')).y, { timeout: 5000 }).toBeLessThan(40);

    // scrolling by hand moves the highlight; exactly one item is current
    await page.locator('.ws-main').hover();
    await page.mouse.wheel(0, -20_000);
    await expect(item('Overview')).toHaveAttribute('aria-current', 'true');
    await expect(nav.locator('[aria-current="true"]')).toHaveCount(1);

    // and it works from the keyboard
    await item('Compare').focus();
    await page.keyboard.press('Enter');
    await expect(item('Compare')).toHaveAttribute('aria-current', 'true');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('ws-compare');
  });

  test('the last area stays highlighted after its sidebar click even though it cannot reach the top of a tall canvas', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 1700 });
    await openApp(page);
    const nav = page.getByRole('navigation', { name: 'Workspace sections' });
    await nav.getByRole('button', { name: 'Guide' }).click();
    await expect(nav.getByRole('button', { name: 'Guide' })).toHaveAttribute('aria-current', 'true');
    await page.waitForTimeout(900); // the smooth scroll has finished; the highlight must not slide to a neighbour
    await expect(nav.getByRole('button', { name: 'Guide' })).toHaveAttribute('aria-current', 'true');
    await expect(nav.locator('[aria-current="true"]')).toHaveCount(1);
  });
  test('tablet: the sidebar becomes one row of chips under the header, and the actions stay in the header', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1000, height: 900 });
    await openApp(page);
    const head = await box(page, '.ws-head');
    const side = await box(page, '.ws-side');
    const main = await box(page, '.ws-main');
    expect(side.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    expect(main.y).toBeGreaterThanOrEqual(side.y + side.height - 1);
    const ys = await page.locator('.ws-nav-item').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(1);
    const run = await box(page, '#run-button');
    expect(run.y + run.height).toBeLessThanOrEqual(head.y + head.height);
    expect(await page.locator('.ws-main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
  });

  test('phone: the actions dock at the bottom of the screen, the last card clears the dock, and nothing scrolls sideways', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);

    const run = await box(page, '#run-button');
    expect(run.y + run.height).toBeGreaterThan(844 - 24);
    expect(run.y + run.height).toBeLessThanOrEqual(844);
    const bugfix = await box(page, '#bugfix-button');
    expect(bugfix.x + bugfix.width).toBeLessThanOrEqual(390);
    const close = (await page.getByRole('button', { name: 'Close workspace' }).boundingBox())!;
    expect(close.x + close.width).toBeLessThanOrEqual(390);
    expect(close.width).toBeGreaterThanOrEqual(44);

    await page.locator('.ws-main').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
    expect((await box(page, '#run-button')).y).toBe(run.y); // the dock does not move
    const dockTop = (await box(page, '.ws-cmds')).y;
    const lastCard = await box(page, '#ws-guide .ws-card:last-of-type');
    expect(lastCard.y + lastCard.height).toBeLessThanOrEqual(dockTop + 1);

    expect(await page.locator('.ws-main').evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('laptop 1366 x 657: the sidebar fits without scrolling, each switch is one line, and scrollbars have no grey track', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1366, height: 657 });
    await openApp(page);
    const side = page.locator('.ws-side');
    expect(await side.evaluate((el) => el.scrollHeight - el.clientHeight)).toBeLessThanOrEqual(0);
    await expect(page.getByTestId('pyodide-pill')).toBeInViewport({ ratio: 1 });
    for (const id of ['#eyes-free-toggle', '#speech-toggle', '#mute-toggle']) {
      const lines = await page.locator(`${id} .mode-name`).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
      expect(lines, `${id} label wraps`).toBe(1);
    }
    // The key is a visual cap; assistive technology gets it from aria-keyshortcuts, and the name stays the plain words.
    await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-keyshortcuts', 'B');
    await expect(page.getByRole('button', { name: 'Eyes-Free Challenge Mode', exact: true })).toHaveCount(1);

    const bar = await page.locator('.ws-main').evaluate((el) => ({
      track: getComputedStyle(el, '::-webkit-scrollbar-track').backgroundColor,
      thumb: getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor,
    }));
    expect(bar.track).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(bar.thumb).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    // The story page's own scrollbar is not shown beside the workspace's.
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  });

  test('0 critical or serious axe violations in the opened workspace, traced, at desktop, tablet and phone width', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const found: string[] = [];
    found.push(...(await seriousAxeViolations(page, 'workspace-desktop-empty')));
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    found.push(...(await seriousAxeViolations(page, 'workspace-desktop-traced')));
    await page.setViewportSize({ width: 1000, height: 900 });
    found.push(...(await seriousAxeViolations(page, 'workspace-tablet-traced')));
    await page.setViewportSize({ width: 390, height: 844 });
    found.push(...(await seriousAxeViolations(page, 'workspace-phone-traced')));
    expect(found).toEqual([]);
  });
});