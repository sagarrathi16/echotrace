import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, pyodideState, runTrace, summary, trackExternalRequests } from './helpers';

test.describe('Hunt 3: real V8 .cpuprofile (REQ-01.4, REQ-06.1)', () => {
  test('lists all three Acoustic Bug Hunts as selectable presets', async ({ page }) => {
    await openApp(page);
    const values = await page.locator('#preset-select option').evaluateAll((opts) => opts.map((o) => (o as HTMLOptionElement).value));
    expect(values).toEqual(expect.arrayContaining(['hunt1-a', 'hunt1-b', 'hunt2', 'hunt3']));
    await expect(page.locator('#preset-select option[value="hunt3"]')).toHaveText(/Hunt 3: Real V8 \.cpuprofile Slow Checkout Trace/);
  });

  test('plays the recorded profile: dominant frame is a hotspot, sawtooth cues, valid treegrid, 0 requests after warm-up', async ({ page }) => {
    const external = trackExternalRequests(page);
    await openApp(page);
    // Pyodide's own warm-up download is legitimate; measure only what happens after it settles.
    await pyodideState(page);
    const settled = external.urls.length;
    await choosePreset(page, PRESET.hunt3);

    // Profile data is read-only and explains why line highlighting is off.
    await expect(page.locator('#code-input')).toHaveAttribute('readonly', '');
    await expect(page.getByTestId('editor-note')).toContainText('line numbers belong to the profiled script');
    await expect(page.locator('#language-select')).toBeDisabled();
    await expect(page.locator('#language-select')).toHaveValue('cpuprofile');

    await runTrace(page);
    const s = await summary(page);
    expect(s.text).toMatch(/^Profiled \d+ samples/);
    expect(s.text).toContain('findProduct');
    expect(s.hotspots).toBeGreaterThan(0);
    expect(s.halted).toBe(false);
    await expect(page.getByTestId('run-status')).toContainText('no Worker');

    const levels = await page.evaluate(() =>
      [...document.querySelectorAll('[role="treegrid"] [role="row"][aria-level]')].map((r) => ({
        level: Number(r.getAttribute('aria-level')),
        pos: Number(r.getAttribute('aria-posinset')),
        size: Number(r.getAttribute('aria-setsize')),
      })),
    );
    expect(levels.length).toBeGreaterThan(3);
    for (const r of levels) {
      expect(r.level).toBeGreaterThanOrEqual(1);
      expect(r.pos).toBeGreaterThanOrEqual(1);
      expect(r.pos).toBeLessThanOrEqual(r.size);
    }

    await page.locator('#play-button').click();
    await expect.poll(() => page.evaluate(() => window.__echotrace?.lastSchedule?.cues.length ?? 0)).toBeGreaterThan(0);
    const cues = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.map((c) => ({ timbre: c.timbre, halt: c.isHaltChime, line: c.line, nodeId: c.nodeId })));
    expect(cues.some((c) => c.timbre === 'sawtooth' && !c.halt)).toBe(true);
    for (const c of cues) {
      expect(c.line).toBeGreaterThanOrEqual(1);
      expect(c.nodeId.length).toBeGreaterThan(0);
    }
    // The line highlight stays off for profile data even while cues drive the cursor.
    await expect(page.getByTestId('active-line-highlight')).toHaveCount(0);

    expect(external.urls.slice(settled)).toEqual([]);
  });

  test('has zero critical or serious axe violations', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt3);
    await runTrace(page);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    const bad = results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
    expect(bad).toEqual([]);
  });

  test('switching back to a code hunt restores the editable editor', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt3);
    await choosePreset(page, PRESET.hunt1A);
    await expect(page.locator('#code-input')).not.toHaveAttribute('readonly', '');
    await expect(page.locator('#language-select')).toBeEnabled();
    await runTrace(page);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
  });
});
