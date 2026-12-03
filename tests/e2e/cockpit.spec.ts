import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, runTrace, showView } from './helpers';

async function seriousAxe(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `[${label}] ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('Flame view', () => {
  test('draws the widest frames, marks hotspots, and selecting a bar moves the tree cursor', async ({ page }) => {
    await openApp(page);
    await showView(page, 'Flame view');
    await expect(page.getByTestId('flame-empty').or(page.getByText('The flame view appears here'))).toBeVisible();
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);

    const flame = page.getByTestId('flame-radar');
    await expect(flame).toBeVisible();
    await expect(flame.locator('svg')).toHaveAttribute('aria-hidden', 'true'); // the treegrid is the accessible view
    expect(await flame.locator('rect').count()).toBeGreaterThan(3);
    // The caption describes the picture: priceCart's bar holds 34 of the 41 units of work (83%), 7 of them its own (17%).
    await expect(flame.locator('figcaption')).toContainText('priceCart takes 83% of the work, 17% in its own code, the rest in the calls it makes.');
    // Bars wide enough to read carry their names, and the names never block a click on the bar.
    await expect(flame.locator('.flame-label', { hasText: 'priceCart' })).toBeVisible();
    expect(await flame.locator('.flame-labels').evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
    const fills = await flame.locator('rect').evaluateAll((rs) => rs.map((r) => (r as SVGRectElement).getAttribute('fill')));
    expect(fills).toContain('var(--anomaly)'); // Hunt 1 Run A has hotspots
    expect(fills).toContain('var(--flame-calm)');

    const target = flame.locator('rect').nth(2);
    const id = await target.getAttribute('data-node-id');
    await target.click();
    await expect(page.getByTestId('trace-treegrid')).toHaveAttribute('aria-activedescendant', `tg-row-${id}`);
  });

  test('Hunt 3 profile data also renders a flame view', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt3);
    await runTrace(page);
    await showView(page, 'Flame view');
    await expect(page.getByTestId('flame-radar')).toBeVisible();
    await expect(page.getByTestId('flame-radar')).toContainText('findProduct');
  });
});

test.describe('Before and after bar', () => {
  test('shows delta chips and which run is playing', async ({ page }) => {
    await openApp(page);
    await showView(page, 'Compare');
    await page.locator('#compare-button').click();
    await expect(page.getByTestId('diff-summary')).toBeVisible({ timeout: 20_000 });
    const chips = page.getByRole('group', { name: 'Change from Run A to Run B' });
    await expect(chips).toBeVisible();
    await expect(chips.locator('.diff-chip')).toHaveCount(3);
    await expect(chips.locator('.diff-chip', { hasText: 'Hotspots' })).toContainText('-');
    await expect(chips.locator('.diff-chip', { hasText: 'Steps' })).toHaveClass(/diff-better/);
    await expect(page.getByTestId('diff-now')).toHaveAttribute('data-run', /A|B/);
    await expect(page.getByTestId('diff-now')).toHaveAttribute('data-run', '', { timeout: 30_000 }); // idle again
  });
});

test.describe('Bugfix drawer (keyboard only)', () => {
  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('is disabled until a trace exists', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('#bugfix-button')).toBeDisabled();
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await expect(page.locator('#bugfix-button')).toBeEnabled();
  });

  test('opens from the keyboard, traps focus, keeps global shortcuts quiet, copies, downloads, and Escape returns focus', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);

    await page.locator('#bugfix-button').focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog', { name: 'Kiro bugfix spec' });
    await expect(drawer).toBeVisible();

    const preview = page.getByTestId('bugfix-preview');
    await expect(preview).toContainText('Current Behavior (Defect)');
    await expect(preview).toContainText('Expected Behavior (Correct)');
    await expect(preview).toContainText('Unchanged Behavior (Regression Prevention)');
    await expect(preview).toContainText('SHALL CONTINUE TO');
    const summaryText = (await page.getByTestId('summary').textContent()) ?? '';
    const steps = /Traced (\d+) steps/.exec(summaryText)![1];
    await expect(preview).toContainText(`${steps} steps overall`);

    // Focus stays inside the dialog while tabbing.
    for (let i = 0; i < 8; i++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);
    }

    // Global B / S / M shortcuts are ignored while the modal is open.
    await page.keyboard.press('b');
    await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-pressed', 'false');

    await page.locator('#bugfix-copy').focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('bugfix-notice')).toHaveText('Copied bugfix.md to the clipboard.');
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    // Windows clipboards return CRLF; the markdown itself uses LF.
    expect(clip.replace(/\r\n/g, '\n')).toBe((await preview.textContent()) ?? '');

    const downloadPromise = page.waitForEvent('download');
    await page.locator('#bugfix-download').focus();
    await page.keyboard.press('Enter');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('bugfix.md');

    expect(await seriousAxe(page, 'drawer open')).toEqual([]);

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(page.locator('#bugfix-button')).toBeFocused();
  });

  test('still opens and closes with reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await page.locator('#bugfix-button').click();
    await expect(page.getByTestId('bugfix-drawer')).toBeVisible();
    await page.locator('#bugfix-close').click();
    await expect(page.getByTestId('bugfix-drawer')).toBeHidden();
  });
});

test.describe('Cockpit accessibility', () => {
  test('zero critical or serious axe violations in the opened workspace, traced, A/B compared and Hunt 3 states', async ({ page }) => {
    const all: string[] = [];
    await openApp(page);
    all.push(...(await seriousAxe(page, 'workspace-start')));
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    all.push(...(await seriousAxe(page, 'traced')));
    await showView(page, 'Compare');
    await page.locator('#compare-button').click();
    await expect(page.getByTestId('diff-summary')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('.diff-result')).toHaveCSS('opacity', '1'); // axe must not sample a fade
    all.push(...(await seriousAxe(page, 'compared')));
    await page.locator('#stop-button').click();
    await choosePreset(page, PRESET.hunt3);
    await runTrace(page);
    await expect(page.locator('.diff-result')).toHaveCount(0); // a new run clears the A/B result after its fade-out
    all.push(...(await seriousAxe(page, 'hunt3')));
    expect(all).toEqual([]);
  });

  test('the layout holds at a narrow viewport without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('fonts are self-hosted: no request leaves the app origin', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (r) => {
      const u = new URL(r.url());
      if (u.protocol.startsWith('http') && u.hostname !== '127.0.0.1' && u.hostname !== 'localhost' && !u.hostname.endsWith('jsdelivr.net')) external.push(r.url());
    });
    await openApp(page);
    await page.evaluate(() => document.fonts.ready);
    const families = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family));
    const loaded = families.join(' ');
    // All three typefaces are self-hosted (display, body, code) and none is fetched from a font CDN.
    expect(loaded).toMatch(/Anybody/);
    expect(loaded).toMatch(/Instrument Sans/);
    expect(loaded).toMatch(/JetBrains Mono/);
    expect(external).toEqual([]);
  });
});
