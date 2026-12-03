/**
 * The full-window workspace: how it opens and closes, what the page behind it does, how files and presets from the
 * story page land in it, its layout at each screen size, the view tabs, and the sound track. The demo inside it is
 * covered by the AC-mapped suite.
 */
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, activeRow, choosePreset, cpuProfileText, openApp, openLanding, runTrace, seriousAxeViolations, showView, summary, viewTab, workspace } from './helpers';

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
    await expect(page.locator('#preset-select option:checked')).toHaveText(/^Hunt 2: /);
    await expect(page.locator('.finding-program')).toHaveText('The runaway Python loop');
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

/** How far the workspace itself can scroll, down and sideways (0 and 0 when everything fits on one screen). */
const overflowOf = (page: Page) => page.locator('.workspace').evaluate((el) => ({ x: el.scrollWidth - el.clientWidth, y: el.scrollHeight - el.clientHeight }));

const VIEWS = ['Sonar', 'Flame view', 'Compare', 'Transcript', 'Open a file', 'Guide'] as const;

test.describe('Workspace layout', () => {
  test('desktop: header, sound track, the work beside the call tree and views, and a status bar, all on one screen', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);

    const head = await box(page, '.ws-head');
    const track = await box(page, '.ws-track');
    const finding = await box(page, '.ws-finding');
    const code = await box(page, '.ws-code');
    const tree = await box(page, '.ws-tree');
    const views = await box(page, '.ws-views');
    const status = await box(page, '.ws-status');
    expect(head).toMatchObject({ x: 0, y: 0, width: 1440 });
    expect(track.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
    expect(track.width).toBeGreaterThan(1400);
    // left: the finding over the code; right: the call tree over the views
    expect(finding.y).toBeGreaterThanOrEqual(track.y + track.height - 1);
    expect(code.y).toBeGreaterThanOrEqual(finding.y + finding.height - 1);
    expect(Math.abs(tree.y - finding.y)).toBeLessThan(2);
    expect(tree.x).toBeGreaterThanOrEqual(finding.x + finding.width - 1);
    expect(views.y).toBeGreaterThanOrEqual(tree.y + tree.height - 1);
    expect(Math.abs(views.x - tree.x)).toBeLessThan(2);
    // the status bar is the bottom edge, and only the panes scroll
    expect(Math.round(status.y + status.height)).toBe(900);
    expect(await overflowOf(page)).toEqual({ x: 0, y: 0 });
    expect(await page.evaluate(() => window.scrollY)).toBe(0);

    // the actions and Close sit in the header, on one row
    const run = await box(page, '#run-button');
    const close = page.getByRole('button', { name: 'Close workspace' });
    const closeBox = (await close.boundingBox())!;
    expect(run.y).toBeGreaterThanOrEqual(head.y);
    expect(run.y + run.height).toBeLessThanOrEqual(head.y + head.height);
    expect(Math.abs(run.y - closeBox.y)).toBeLessThan(6);

    // scrollbars have a thumb but no grey track, and the story page's own scrollbar is not shown beside the workspace
    const bar = await page.locator('.ws-tabpanel:not([hidden])').evaluate((el) => ({
      track: getComputedStyle(el, '::-webkit-scrollbar-track').backgroundColor,
      thumb: getComputedStyle(el, '::-webkit-scrollbar-thumb').backgroundColor,
    }));
    expect(bar.track).toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(bar.thumb).not.toMatch(/rgba\(0, 0, 0, 0\)|transparent/);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden');
  });

  for (const [width, height] of [
    [1280, 680],
    [1366, 657],
    [1536, 770],
    [1920, 950],
  ] as const) {
    test(`laptop ${width} x ${height}: everything fits on one screen, each pane keeps room to work, and each switch is one line`, async ({ page }) => {
      await noCdn(page);
      await page.setViewportSize({ width, height });
      await openApp(page);
      await choosePreset(page, PRESET.hunt1A);
      await runTrace(page);
      expect(await overflowOf(page)).toEqual({ x: 0, y: 0 });
      for (const sel of ['#run-button', '#bugfix-button', '[data-testid="pyodide-pill"]', '#eyes-free-toggle', '#speech-toggle', '#mute-toggle']) {
        await expect(page.locator(sel), sel).toBeInViewport({ ratio: 1 });
      }
      for (const id of ['#eyes-free-toggle', '#speech-toggle', '#mute-toggle']) {
        const lines = await page.locator(`${id} .mode-name`).evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
        expect(lines, `${id} label wraps`).toBe(1);
      }
      for (const sel of ['.ws-code .editor-inner', '.ws-tree .treegrid', '.ws-tabpanel:not([hidden])']) {
        expect((await box(page, sel)).height, `${sel} height`).toBeGreaterThan(120);
      }
      // The key is a visual cap; assistive technology gets it from aria-keyshortcuts, and the name stays the plain words.
      await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-keyshortcuts', 'B');
      await expect(page.getByRole('button', { name: 'Eyes-Free Challenge Mode', exact: true })).toHaveCount(1);
    });
  }

  test('the Finding pane names the program before a run, then gives the summary, the way to the culprit and four facts', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await expect(page.locator('.finding-program')).toHaveText('The slow shopping cart');
    await expect(page.getByTestId('hunt-brief')).toContainText('Listen for the sawtooth stutter');
    await expect(page.getByTestId('kpi-steps')).toHaveCount(0);

    await runTrace(page);
    const s = await summary(page);
    await expect(page.locator('.finding-program')).toHaveCount(0);
    await expect(page.getByTestId('culprit-button')).toBeVisible();
    await expect(page.getByTestId('kpi-steps').locator('strong')).toHaveText(s.events.toLocaleString('en-US'));
    await expect(page.locator('.fact', { hasText: 'Hotspots' }).locator('strong')).toHaveText(String(s.hotspots));
    await expect(page.getByTestId('kpi-status')).toContainText('Hotspot');
    // the restart counter only shows once the watchdog has had to restart a Worker
    await expect(page.getByTestId('restart-count')).toHaveClass('visually-hidden');

    await choosePreset(page, PRESET.stressLoop);
    await runTrace(page);
    await expect(page.getByTestId('kpi-status')).toContainText('Halted');
    await expect(page.getByTestId('kpi-steps').locator('strong')).toHaveText('5,000');
  });

  test('an old result says so, at the top of the Finding pane, after picking another program or editing the code', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await runTrace(page);
    const stale = page.getByTestId('stale-note');
    await expect(stale).toHaveCount(0);

    await choosePreset(page, PRESET.deepCalls);
    await expect(stale).toHaveText('This is the last run of the slow shopping cart. Press Run trace to trace a chain of eight nested calls.');
    // it comes before the result it qualifies
    expect((await box(page, '[data-testid="stale-note"]')).y).toBeLessThan((await box(page, '[data-testid="summary"]')).y);

    await choosePreset(page, PRESET.hunt1A);
    await expect(stale).toHaveCount(0);
    await page.locator('#code-input').press('End');
    await page.locator('#code-input').pressSequentially(' ');
    await expect(stale).toHaveText('You changed the code since this run. Press Run trace to trace it again.');
    await runTrace(page);
    await expect(stale).toHaveCount(0);
  });

  test('the views are tabs: one shows at a time, the arrow keys, Home and End move between them, and the palette opens one', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const list = page.getByRole('tablist', { name: 'Views' });
    await expect(list.getByRole('tab')).toHaveText([...VIEWS]);
    await expect(viewTab(page, 'Sonar')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveCount(1); // the hidden panels are out of the accessibility tree
    await expect(page.getByRole('tabpanel', { name: 'Sonar' })).toBeVisible();
    await expect(page.getByTestId('sonar-canvas')).toBeVisible();
    // only the shown tab is in the Tab order
    await expect(list.locator('[role="tab"][tabindex="0"]')).toHaveCount(1);

    await viewTab(page, 'Sonar').focus();
    await page.keyboard.press('ArrowRight');
    await expect(viewTab(page, 'Flame view')).toBeFocused();
    await expect(viewTab(page, 'Flame view')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel', { name: 'Flame view' })).toBeVisible();
    await expect(page.getByTestId('sonar-canvas')).toBeHidden();
    await page.keyboard.press('End');
    await expect(viewTab(page, 'Guide')).toBeFocused();
    await expect(page.getByRole('heading', { name: 'What am I looking at?' })).toBeVisible();
    await page.keyboard.press('ArrowRight'); // wraps to the first
    await expect(viewTab(page, 'Sonar')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('ArrowLeft'); // and back to the last
    await expect(viewTab(page, 'Guide')).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('Home');
    await expect(viewTab(page, 'Sonar')).toBeFocused();
    await page.keyboard.press('Tab'); // Tab moves on into the shown panel
    await expect(page.getByRole('tabpanel', { name: 'Sonar' })).toBeFocused();

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Search and actions' })).toBeVisible();
    await page.keyboard.type('transcript');
    await page.keyboard.press('Enter');
    await expect(viewTab(page, 'Transcript')).toHaveAttribute('aria-selected', 'true');
    await expect(viewTab(page, 'Transcript')).toBeFocused();
    await expect(page.getByRole('tabpanel', { name: 'Transcript' })).toContainText('Everything EchoTrace says appears here');
  });

  test('a file dropped on the workspace is imported while "Open a file" is not shown, and a bad one is reported in the Finding pane', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await expect(page.getByTestId('profile-dropzone')).toBeHidden();
    const drop = (name: string, text: string) =>
      page.locator('.ws-code').evaluate(
        (el, file) => {
          const data = new DataTransfer();
          data.items.add(new File([file.text], file.name, { type: 'application/json' }));
          el.dispatchEvent(new DragEvent('dragover', { dataTransfer: data, bubbles: true, cancelable: true }));
          el.dispatchEvent(new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }));
        },
        { name, text },
      );

    await drop('dropped.cpuprofile', cpuProfileText(60, 4000));
    await expect(page.getByTestId('import-status')).toContainText('Imported dropped.cpuprofile');
    await expect(page.locator('#preset-select')).toHaveValue('import');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);

    await drop('broken.json', '{"nodes": [1, 2,');
    const alert = page.getByRole('alert').filter({ hasText: 'Import failed' });
    await expect(alert).toBeInViewport({ ratio: 1 });
    // the error comes first in the pane, above the result that stays in place
    expect((await box(page, '[data-testid="import-error"]')).y).toBeLessThan((await box(page, '[data-testid="summary"]')).y);
    await expect(viewTab(page, 'Sonar')).toHaveAttribute('aria-selected', 'true'); // the view did not change
  });

  test('tablet: one scrolling column, the header stays on top with the actions in it, and nothing scrolls sideways', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 1000, height: 800 });
    await openApp(page);
    await runTrace(page);
    const head = await box(page, '.ws-head');
    const run = await box(page, '#run-button');
    expect(run.y + run.height).toBeLessThanOrEqual(head.y + head.height);
    const code = await box(page, '.ws-code');
    const tree = await box(page, '.ws-tree');
    expect(tree.y).toBeGreaterThanOrEqual(code.y + code.height - 1); // stacked, not side by side
    const overflow = await overflowOf(page);
    expect(overflow.y).toBeGreaterThan(200);
    expect(overflow.x).toBeLessThanOrEqual(0);

    await page.locator('.workspace').evaluate((el) => el.scrollTo({ top: 700, behavior: 'instant' }));
    await expect.poll(() => page.locator('.workspace').evaluate((el) => el.scrollTop)).toBeGreaterThan(600);
    expect((await box(page, '.ws-head')).y).toBe(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('phone: the actions dock at the bottom, the parts stack in reading order, the last of them clears the dock, and nothing scrolls sideways', async ({ page }) => {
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

    const order = ['.ws-track', '.ws-finding', '.ws-code', '.ws-tree', '.ws-views', '.ws-status'];
    const tops: number[] = [];
    for (const sel of order) tops.push((await box(page, sel)).y);
    expect([...tops].sort((a, b) => a - b)).toEqual(tops);

    await page.locator('.workspace').evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: 'instant' }));
    expect((await box(page, '#run-button')).y).toBe(run.y); // the dock does not move
    const dockTop = (await box(page, '.ws-cmds')).y;
    for (const sel of ['[data-testid="pyodide-pill"]', '#mute-toggle']) {
      const b = await box(page, sel);
      expect(b.y + b.height, `${sel} clears the dock`).toBeLessThanOrEqual(dockTop + 1);
    }
    expect((await overflowOf(page)).x).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });

  test('320 px, the WCAG reflow width: nothing scrolls sideways, the docked actions keep their names, and no label spills out of its button', async ({ page }) => {
    await noCdn(page);
    await page.setViewportSize({ width: 320, height: 740 });
    await openApp(page);
    await runTrace(page);
    await expect(page.getByTestId('pyodide-pill')).toHaveAttribute('data-state', 'offline', { timeout: 20_000 }); // the longest pill text
    expect((await overflowOf(page)).x).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    for (const name of ['Run trace', 'Play sound', 'Stop', 'Export bugfix.md']) {
      const button = page.locator('.ws-cmds').getByRole('button', { name, exact: true });
      await expect(button).toBeInViewport({ ratio: 1 });
      expect(await button.evaluate((el) => el.scrollWidth - el.clientWidth), `${name} spills`).toBeLessThanOrEqual(0);
      expect((await button.boundingBox())!.width, `${name} target width`).toBeGreaterThanOrEqual(44);
    }
  });

  test('0 critical or serious axe violations in every view, and traced at laptop, tablet and phone width', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const found: string[] = [];
    found.push(...(await seriousAxeViolations(page, 'workspace-empty')));
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    for (const name of VIEWS) {
      await showView(page, name);
      found.push(...(await seriousAxeViolations(page, `view-${name}`)));
    }
    await showView(page, 'Sonar');
    for (const [width, height] of [
      [1366, 657],
      [1000, 800],
      [390, 844],
    ] as const) {
      await page.setViewportSize({ width, height });
      found.push(...(await seriousAxeViolations(page, `traced-${width}x${height}`)));
    }
    expect(found).toEqual([]);
  });
});

test.describe('Sound track', () => {
  test('is empty before a run, then draws one note per sound, and a playhead follows the audio while it plays', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    const roll = page.getByRole('img', { name: /^Sound track/ });
    await expect(roll).toHaveAccessibleName('Sound track: empty until you run a trace.');
    await expect(page.locator('.track-empty')).toBeVisible();

    await runTrace(page);
    await expect(page.locator('.track-svg > .note').first()).toBeVisible();
    await page.locator('#play-button').click();
    const head = page.locator('.track-playhead');
    await expect(head).toBeVisible();
    const x = () => head.evaluate((el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41);
    // It waits at the start while the audio device wakes up (a first play can take a second), then moves with the clock.
    await expect.poll(x, { timeout: 10_000 }).toBeGreaterThan(0);
    const early = await x();
    await expect.poll(x, { timeout: 5000 }).toBeGreaterThan(early);
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });
    await expect(head).toHaveCount(0);

    // one note per cue the engine played, and the hotspot bursts are the amber ones
    const cues = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.map((c) => ({ hot: c.timbre === 'sawtooth' && !c.isHaltChime })));
    const hot = cues.filter((c) => c.hot).length;
    expect(hot).toBeGreaterThan(1);
    await expect(page.locator('.track-svg > .note')).toHaveCount(cues.length);
    await expect(page.locator('.track-svg > .note-hot')).toHaveCount(hot);
    await expect(roll).toHaveAccessibleName(new RegExp(`^Sound track: ${cues.length} sounds over \\d+\\.\\d seconds, ${hot} hotspot bursts\\.$`));
  });

  test('with reduced motion the playhead steps from sound to sound instead of gliding', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await noCdn(page);
    await openApp(page);
    await runTrace(page);
    await page.locator('#play-button').click();
    const head = page.locator('.track-playhead');
    await expect(head).toBeVisible();
    // the position is set from the cue that is sounding (an inline style), not rewritten on every frame
    await expect.poll(() => head.evaluate((el) => el.style.transform), { timeout: 10_000 }).toMatch(/^translateX\([1-9][\d.]*px\)$/);
    await page.locator('#stop-button').click();
    await context.close();
  });

  test('selecting a note selects its call in the tree, says what it is, and lights the note', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await runTrace(page);
    const note = page.locator('.track-svg > .note', { hasText: 'Hotspot: priceCart' });
    await expect(note).toHaveCount(1);
    await note.click({ position: { x: 2, y: 6 } }); // the left edge of the burst: later notes never cover it
    expect((await activeRow(page)).frame).toBe('priceCart');
    await expect(page.getByTestId('live-announcer')).toHaveText('priceCart, line 11, 7 steps, 6 loop ticks, hotspot. Code: function priceCart(ids) {');
    await expect(page.getByTestId('active-frame')).toContainText('priceCart');
    await expect(page.locator('.note-active')).toHaveCount(1);
  });

  test('after a comparison the track keeps both runs, and a note from Run A brings Run A back on screen', async ({ page }) => {
    await noCdn(page);
    await openApp(page);
    await showView(page, 'Compare');
    await page.locator('#compare-button').click();
    await expect(page.locator('.track-runs')).toContainText('Run B', { timeout: 20_000 });
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1B); // playback ended on Run B
    const total = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.length);
    await expect(page.locator('.track-svg > .note')).toHaveCount(total);
    await expect(page.locator('.track-split')).toHaveCount(1);

    await page.locator('.track-svg > .note', { hasText: 'Run A. Hotspot: priceCart' }).click({ position: { x: 2, y: 6 } });
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1A);
    await expect(page.locator('#code-input')).not.toHaveValue(/new Map/);
    expect((await activeRow(page)).frame).toBe('priceCart');
    await expect(page.getByTestId('stale-note')).toHaveCount(0);
  });
});
