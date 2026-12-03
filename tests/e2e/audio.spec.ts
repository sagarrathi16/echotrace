import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PRESET, choosePreset, openApp, runTrace, showView } from './helpers';

interface RenderStats {
  channels: number;
  mono: { peak: number; rms: number };
  left: { peak: number; rms: number };
  right: { peak: number; rms: number };
}

async function render(page: Page, filter: 'all' | 'healthy' | 'hotspot' | 'halt'): Promise<RenderStats> {
  return page.evaluate((f) => window.__echotrace!.renderOffline(f), filter) as Promise<RenderStats>;
}

/** Count canvas pixels that match the spectrum-bar color (#b8ffe0). */
async function spectrumPixels(page: Page): Promise<number> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="sonar-canvas"]')!;
    const g = canvas.getContext('2d')!;
    const { data } = g.getImageData(0, 0, canvas.width, canvas.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (Math.abs(data[i]! - 184) < 8 && Math.abs(data[i + 1]! - 255) < 8 && Math.abs(data[i + 2]! - 224) < 8) n++;
    }
    return n;
  });
}

test.describe('Anomaly-first WebAudio, Radial Sonar and lockstep cursor (FALSIFY-02)', () => {
  test('rendered levels: healthy stays soft, hotspots cut through, halt chime is loudest; mono keeps every cue', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await page.locator('#play-button').click();
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });

    const healthy = await render(page, 'healthy');
    const hotspot = await render(page, 'hotspot');
    test.info().annotations.push({ type: 'levels-hunt1A', description: JSON.stringify({ healthy: healthy.mono, hotspot: hotspot.mono }) });
    expect(healthy.channels).toBe(2);
    expect(healthy.mono.peak).toBeGreaterThan(0.01);
    expect(healthy.mono.peak).toBeLessThanOrEqual(0.12);
    expect(hotspot.mono.rms).toBeGreaterThan(healthy.mono.rms * 1.5);
    expect(hotspot.mono.peak).toBeGreaterThan(healthy.mono.peak);
    // Pan is additive only: the mono downmix keeps (nearly) the full level of each cue.
    expect(hotspot.mono.peak).toBeGreaterThan(hotspot.left.peak * 0.8);

    await choosePreset(page, PRESET.stressLoop);
    await runTrace(page);
    await page.locator('#play-button').click();
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });
    const halt = await render(page, 'halt');
    test.info().annotations.push({ type: 'levels-halt', description: JSON.stringify(halt.mono) });
    expect(halt.mono.peak).toBeGreaterThan(hotspot.mono.peak * 0.9);
    expect(halt.mono.peak).toBeGreaterThan(healthy.mono.peak * 2);
  });

  test('highlighted line, sonar and treegrid row step in lockstep with the cues (<= 32 ms)', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);

    const idle = await spectrumPixels(page);
    expect(idle).toBe(0);

    await page.locator('#play-button').click();
    const seenLines = new Set<string>();
    const seenRows = new Set<string>();
    let maxSpectrum = 0;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const hl = page.getByTestId('active-line-highlight');
      if (await hl.count()) seenLines.add((await hl.getAttribute('data-line')) ?? '');
      const row = await page.getByTestId('trace-treegrid').getAttribute('aria-activedescendant');
      if (row) seenRows.add(row);
      maxSpectrum = Math.max(maxSpectrum, await spectrumPixels(page));
      if (await page.locator('#play-button').isEnabled()) break;
      await page.waitForTimeout(40);
    }
    expect(seenLines.size).toBeGreaterThan(2);
    expect(seenRows.size).toBeGreaterThan(2);
    expect(maxSpectrum, 'AnalyserNode drove spectrum bars during playback').toBeGreaterThan(20);

    const log = await page.evaluate(() => window.__echotrace!.cursorLog);
    const schedule = await page.evaluate(() => window.__echotrace!.lastSchedule!);
    expect(log.length).toBe(schedule.cues.length);
    for (const entry of log) {
      expect(entry.line).toBeGreaterThanOrEqual(1);
      expect(entry.emitLagMs).toBeLessThanOrEqual(32);
    }
    const commits = log.filter((e) => e.commitLagMs !== null);
    expect(commits.length).toBeGreaterThan(0);
    const worstEmit = Math.max(...log.map((e) => e.emitLagMs));
    const worstCommit = Math.max(...commits.map((e) => e.commitLagMs as number));
    test.info().annotations.push({ type: 'cursor-lag-ms', description: `emit<=${worstEmit.toFixed(1)} commit<=${worstCommit.toFixed(1)} cues=${log.length}` });
    expect(worstCommit).toBeLessThanOrEqual(32);
    // Cue lines match what was highlighted.
    expect(new Set(log.map((e) => String(e.line)))).toEqual(new Set([...seenLines].filter((l) => log.some((e) => String(e.line) === l))));
    // After playback ends the sonar returns to silence.
    await page.waitForTimeout(400);
    expect(await spectrumPixels(page)).toBeLessThan(maxSpectrum);
  });

  test('Run A, a 300 ms gap, then Run B; the editor and tree follow the active run and deltas are shown', async ({ page }) => {
    await openApp(page);
    await showView(page, 'Compare');
    await page.locator('#compare-button').click();
    await expect(page.getByTestId('diff-summary')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#stop-button')).toBeEnabled();
    await expect(page.locator('#code-input')).toHaveValue(/index\.get/, { timeout: 30_000 }); // switched to Run B
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });

    const schedule = await page.evaluate(() => window.__echotrace!.lastSchedule!);
    const a = schedule.cues.filter((c: { run?: string }) => c.run === 'A');
    const b = schedule.cues.filter((c: { run?: string }) => c.run === 'B');
    expect(a.length).toBeGreaterThan(0);
    expect(b.length).toBeGreaterThan(0);
    const lastA = a[a.length - 1]!;
    const gap = b[0]!.offsetMs - (lastA.offsetMs + lastA.durationMs);
    expect(gap).toBeGreaterThanOrEqual(300);
    expect(gap).toBeLessThan(340);

    const runs = await page.evaluate(() => window.__echotrace!.cursorLog.map((e) => e.run));
    expect(runs.indexOf('B')).toBeGreaterThan(runs.lastIndexOf('A'));
    const diff = await page.getByTestId('diff-summary').textContent();
    expect(diff).toMatch(/Steps \d+ -> \d+/);
    expect(diff).toMatch(/hotspots \d+ -> 0/);
  });

  test('Mute All (M) silences the master gain and flattens the sonar', async ({ page }) => {
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await page.locator('#run-button').focus();
    await page.keyboard.press('m');
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.locator('#play-button').click();
    let maxSpectrum = 0;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      maxSpectrum = Math.max(maxSpectrum, await spectrumPixels(page));
      if (await page.locator('#play-button').isEnabled()) break;
      await page.waitForTimeout(40);
    }
    expect(maxSpectrum).toBe(0);
    // The visual cursor still runs while muted (Eyes-Free users keep the line/row stepping).
    const log = await page.evaluate(() => window.__echotrace!.cursorLog.length);
    expect(log).toBeGreaterThan(0);
  });
});
