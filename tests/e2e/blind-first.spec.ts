import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, activeRow, choosePreset, openApp, openLanding, readRows, runTrace, summary, viewTab, workspace } from './helpers';

/** Records every text the given polite regions settle on, in order, from page load. */
async function recordLiveRegions(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __said: Array<{ id: string; text: string }> };
    w.__said = [];
    const watch = (): void => {
      for (const id of ['page-announcer', 'live-announcer']) {
        const el = document.querySelector<HTMLElement & { __watched?: boolean }>(`[data-testid="${id}"]`);
        if (!el || el.__watched) continue;
        el.__watched = true;
        new MutationObserver(() => {
          const text = el.textContent ?? '';
          if (text !== '') w.__said.push({ id, text });
        }).observe(el, { childList: true, characterData: true, subtree: true });
      }
    };
    new MutationObserver(watch).observe(document, { subtree: true, childList: true });
  });
}

const said = (page: Page, id: string): Promise<string[]> =>
  page.evaluate((region) => (window as unknown as { __said: Array<{ id: string; text: string }> }).__said.filter((s) => s.id === region).map((s) => s.text), id);

const clearSaid = (page: Page): Promise<void> => page.evaluate(() => void ((window as unknown as { __said: unknown[] }).__said.length = 0));

test.describe('The story page speaks, not only the workspace', () => {
  test('the hero before/after is narrated in a polite region: what plays, the switch to Run B, then the result', async ({ page }) => {
    await recordLiveRegions(page);
    await openLanding(page);
    const region = page.getByTestId('page-announcer');
    await expect(region).toHaveAttribute('aria-live', 'polite');

    await page.locator('#hear-button').click();
    await expect(page.locator('.hero-caption')).toContainText('That was a real run', { timeout: 40_000 });
    await expect.poll(() => said(page, 'page-announcer')).toEqual([
      'Playing Run A, the slow shopping cart.',
      'Now Run B, the fixed shopping cart.',
      'Done. Run B took 9 fewer steps (49 to 40), hotspots went from 7 to 0.',
    ]);
    // The result is spoken words: no arrows or percent signs for a screen reader to spell out.
    expect((await said(page, 'page-announcer')).join(' ')).not.toMatch(/->|%/);
  });

  test('a "Hear it" tile says what it plays, then its finding, and nothing while the sound plays', async ({ page }) => {
    await recordLiveRegions(page);
    await openLanding(page);
    await page.getByRole('button', { name: 'Hear the slowdown' }).click();
    await expect
      .poll(() => said(page, 'page-announcer'), { timeout: 40_000 })
      .toEqual([
        'Playing the slow shopping cart.',
        'Done. Traced 49 steps across depth 3. Hotspot: priceCart at line 11 calls findProduct 6 times, and every call runs its own loop (21 loop ticks in all).',
      ]);
  });

  test('after the hero plays, the workspace shows the run that played last, and the picker agrees with the code', async ({ page }) => {
    await openLanding(page);
    await page.locator('#hear-button').click();
    await expect(page.locator('.hero-caption')).toContainText('That was a real run', { timeout: 40_000 });

    await page.locator('#open-workspace').click();
    await expect(workspace(page)).toBeVisible();
    // Before the fix the picker said "Run A" while the editor held the Map fix, so Run trace reported "No hotspots".
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1B);
    await expect(page.locator('#preset-select option:checked')).toHaveText('Hunt 1: patched Map lookup (Run B)');
    await expect(page.locator('#code-input')).toHaveValue(/new Map/);
    // The comparison that just played is the view on show, with its result.
    await expect(viewTab(page, 'Compare')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('diff-summary')).toBeVisible();

    await choosePreset(page, PRESET.hunt1A);
    await expect(page.locator('#code-input')).not.toHaveValue(/new Map/);
    await runTrace(page);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
  });
});

test.describe('From the finding to the culprit in one action', () => {
  test('Go to the culprit puts keyboard focus on the culprit row, plays it, and reads its line of code', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const button = page.getByTestId('culprit-button');
    await expect(button).toHaveText('Go to the culprit: priceCart, line 11');

    await button.click();
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('treegrid');
    const row = await activeRow(page);
    expect(row.frame).toBe('priceCart');
    expect(row.line).toBe(11);
    expect(row.hotspot).toBe(true);
    await expect(page.getByTestId('live-announcer')).toHaveText('Culprit: priceCart, line 11, 7 steps, 6 loop ticks, hotspot. Code: function priceCart(ids) {');
    // The arrow keys work from there at once.
    await page.keyboard.press('ArrowDown');
    expect((await activeRow(page)).frame).toBe('findProduct');
    await expect(page.getByTestId('live-announcer')).toContainText('Code: function findProduct(id) {');
  });

  test('it reaches a culprit twelve levels down in a real .cpuprofile', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt3);
    await runTrace(page);
    await page.getByTestId('culprit-button').click();
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('treegrid');
    const row = await activeRow(page);
    expect(row.frame).toBe('findProduct');
    expect(row.hotspot).toBe(true);
    expect(row.level).toBeGreaterThanOrEqual(10);
    // Profile line numbers belong to another file, so no code is read for them.
    await expect(page.getByTestId('live-announcer')).toContainText('Culprit: findProduct');
    await expect(page.getByTestId('live-announcer')).not.toContainText('Code:');
  });

  test('in Eyes-Free Challenge Mode the button and the captions do not give the answer away', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await page.locator('#eyes-free-toggle').click();
    const button = page.getByTestId('culprit-button');
    await expect(button).toHaveText('Go to the culprit in the call tree');
    await button.click();
    await expect(page.getByTestId('live-announcer')).toContainText('Culprit: priceCart, line 11');
    await expect(page.getByTestId('live-announcer')).not.toContainText('Code:');

    // The demo beat: B from inside the call tree lifts the veil onto the culprit line, and now the code is read.
    await expect.poll(() => page.evaluate(() => document.activeElement?.getAttribute('role'))).toBe('treegrid');
    await page.keyboard.press('b');
    await expect(page.getByTestId('eyes-free-curtain')).toHaveCount(0);
    await expect(page.getByTestId('active-line-highlight')).toHaveAttribute('data-line', '11');
    await expect(page.getByTestId('live-announcer')).toHaveText('Source revealed. Culprit: priceCart, line 11, 7 steps, 6 loop ticks, hotspot. Code: function priceCart(ids) {');
  });

  test('a healthy run has no culprit button', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1B);
    await runTrace(page);
    await expect(page.getByTestId('summary')).toContainText('No hotspots');
    await expect(page.getByTestId('culprit-button')).toHaveCount(0);
  });
});

test.describe('Rows and playback for a screen reader', () => {
  test('every call-tree row reads as a sentence: frame, line, depth, ticks and state', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const grid = page.getByTestId('trace-treegrid');
    await expect(grid.getByRole('columnheader')).toHaveText(['Frame', 'Line', 'Depth', 'Hotspot / Ticks', 'Status']);
    await expect(grid.getByRole('row', { name: 'priceCart line 11 depth 2 Hotspot 6 ticks Hotspot' })).toHaveCount(1);
    const rows = await readRows(page);
    expect(rows.find((r) => r.frame === 'priceCart')).toMatchObject({ line: 11, ticks: 6, status: 'Hotspot' });
  });

  test('while a sound plays, the live region says what plays and then the result; captions go to the log once per frame', async ({ page }) => {
    await recordLiveRegions(page);
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await clearSaid(page);
    const logBefore = await page.getByTestId('transcript-log').locator('li').count();

    await page.locator('#play-button').click();
    await expect(page.locator('#stop-button')).toBeEnabled();
    await expect(page.locator('#stop-button')).toBeDisabled({ timeout: 30_000 });
    const s = await summary(page);
    await expect.poll(() => said(page, 'live-announcer')).toEqual(['Playing the slow shopping cart.', `Done. ${s.text}`]);

    const added = (await page.getByTestId('transcript-log').locator('li').allTextContents()).slice(logBefore);
    // Per-call captions look like "Hotspot: findProduct, 1 loop tick, line 4" (the closing summary also says "Hotspot:").
    const captions = added.filter((t) => /Hotspot: \w+, \d+ loop ticks?, line \d+$/.test(t));
    // Seven hotspot calls play (priceCart and six findProduct), but each frame is captioned once.
    expect(captions).toHaveLength(2);
    expect(captions[0]).toContain('Hotspot: priceCart, 6 loop ticks, line 11');
    expect(captions[1]).toContain('Hotspot: findProduct, 1 loop tick, line 4');
  });

  test('Stop cancels the closing summary', async ({ page }) => {
    await recordLiveRegions(page);
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await clearSaid(page);
    await page.locator('#play-button').click();
    await expect(page.locator('#stop-button')).toBeEnabled();
    await page.locator('#stop-button').click();
    await page.waitForTimeout(6000); // longer than the whole playback
    expect(await said(page, 'live-announcer')).toEqual(['Playing the slow shopping cart.']);
  });
});

test.describe('Windows High Contrast (forced colors)', () => {
  test('toggle state, the active row and the culprit line stay visible when the theme replaces backgrounds', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await page.locator('#mute-toggle').click();
    const disc = (id: string) => page.evaluate((sel) => getComputedStyle(document.querySelector(sel)!, '::before').backgroundColor, id);
    const on = await disc('#mute-toggle');
    const off = await disc('#speech-toggle');
    expect(on).not.toBe(off);
    expect(on).not.toMatch(/rgba\(\d+, \d+, \d+, 0\)|transparent/);

    await page.getByTestId('culprit-button').click();
    const rowBg = await page.evaluate(() => {
      const id = document.querySelector('[role="treegrid"]')!.getAttribute('aria-activedescendant')!;
      return getComputedStyle(document.getElementById(id)!).backgroundColor;
    });
    expect(rowBg).not.toMatch(/rgba\(\d+, \d+, \d+, 0\)|transparent/);
    const lineBg = await page.evaluate(() => getComputedStyle(document.querySelector('[data-testid="culprit-line-highlight"]')!).backgroundColor);
    expect(lineBg).not.toMatch(/rgba\(\d+, \d+, \d+, 0\)|transparent/);
    // No axe run here: axe-core measures contrast from the authored colours, which a forced-colours theme replaces,
    // so it reports the whole page. Contrast with the real palette is covered by the other axe tests.
  });
});
