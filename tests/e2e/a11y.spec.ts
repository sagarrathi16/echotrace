import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, runTrace } from './helpers';

const grid = (page: Page) => page.getByTestId('trace-treegrid');

async function activeRow(page: Page): Promise<{ id: string; level: number; expanded: string | null; text: string }> {
  return page.evaluate(() => {
    const g = document.querySelector('[role="treegrid"]')!;
    const id = g.getAttribute('aria-activedescendant')!;
    const row = document.getElementById(id)!;
    return {
      id,
      level: Number(row.getAttribute('aria-level')),
      expanded: row.getAttribute('aria-expanded'),
      text: row.querySelector('[role="gridcell"]')!.textContent!.replace(/^[▾▸·]/, '').trim(),
    };
  });
}

async function axeViolations(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `[${label}] ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('Semantic treegrid, Eyes-Free Mode and speech hygiene (FALSIFY-03)', () => {
  test.beforeEach(async ({ page }) => {
    // Count every speech call the page makes (default must be zero).
    await page.addInitScript(() => {
      const log: string[] = [];
      (window as unknown as { __speech: string[] }).__speech = log;
      const synth = window.speechSynthesis;
      if (!synth) return;
      const speak = synth.speak.bind(synth);
      const cancel = synth.cancel.bind(synth);
      synth.speak = (u: SpeechSynthesisUtterance) => {
        log.push('speak');
        speak(u);
      };
      synth.cancel = () => {
        log.push('cancel');
        cancel();
      };
    });
    await openApp(page);
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    await grid(page).focus();
  });

  test('treegrid exposes valid ARIA and is fully keyboard-operable', async ({ page }) => {
    await expect(grid(page)).toHaveAttribute('aria-label', 'Execution Trace Call Tree');
    const rows = await page.evaluate(() =>
      [...document.querySelectorAll('[role="treegrid"] [role="row"][aria-level]')].map((r) => ({
        level: Number(r.getAttribute('aria-level')),
        pos: Number(r.getAttribute('aria-posinset')),
        size: Number(r.getAttribute('aria-setsize')),
        expanded: r.getAttribute('aria-expanded'),
      })),
    );
    expect(rows.length).toBeGreaterThan(5);
    for (const r of rows) {
      expect(r.level).toBeGreaterThanOrEqual(1);
      expect(r.pos).toBeGreaterThanOrEqual(1);
      expect(r.pos).toBeLessThanOrEqual(r.size);
    }

    const start = await activeRow(page);
    expect(start.level).toBe(1);
    await page.keyboard.press('ArrowDown');
    expect((await activeRow(page)).level).toBe(2);
    await page.keyboard.press('End');
    const last = await activeRow(page);
    await page.keyboard.press('Home');
    expect((await activeRow(page)).id).toBe(start.id);
    expect(last.id).not.toBe(start.id);

    // Collapse and expand the root with ArrowLeft / ArrowRight.
    await page.keyboard.press('ArrowLeft');
    expect((await activeRow(page)).expanded).toBe('false');
    expect(await page.locator('[role="treegrid"] [role="row"][aria-level]').count()).toBe(1);
    await page.keyboard.press('ArrowRight');
    expect((await activeRow(page)).expanded).toBe('true');
    await page.keyboard.press('ArrowRight'); // enters first child
    expect((await activeRow(page)).level).toBe(2);
    await page.keyboard.press('ArrowLeft'); // leaf-or-expanded behaviour: collapses or goes to parent
    // Alt+ArrowUp jumps to the parent frame; Alt+ArrowDown jumps to the next hotspot.
    await page.keyboard.press('Home');
    await page.keyboard.press('Alt+ArrowDown');
    const hot = await activeRow(page);
    await expect(page.locator(`#${hot.id}`)).toHaveClass(/tg-hotspot/);
    await page.keyboard.press('Alt+ArrowUp');
    expect((await activeRow(page)).level).toBe(hot.level - 1);

    // Enter and Space toggle expansion.
    await page.keyboard.press('Home');
    const before = (await activeRow(page)).expanded;
    await page.keyboard.press('Enter');
    expect((await activeRow(page)).expanded).not.toBe(before);
    await page.keyboard.press('Space');
    expect((await activeRow(page)).expanded).toBe(before);
  });

  test('20 rapid steps in 2 s produce one settled polite announcement (debounce >= 180 ms)', async ({ page }) => {
    await page.evaluate(() => {
      const el = document.querySelector('[data-testid="live-announcer"]')!;
      const w = window as unknown as { __live: Array<{ t: number; text: string }> };
      w.__live = [];
      new MutationObserver(() => w.__live.push({ t: performance.now(), text: el.textContent ?? '' })).observe(el, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
    await page.keyboard.press('Home');
    await page.waitForTimeout(400); // let the Home announcement settle, then measure the burst
    await page.evaluate(() => ((window as unknown as { __live: unknown[] }).__live.length = 0));

    // 20 keydowns, exactly 100 ms apart, dispatched inside the page (no CDP round-trip jitter).
    const burstMs = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const el = document.querySelector('[role="treegrid"]')!;
          const start = performance.now();
          let i = 0;
          const step = (): void => {
            const key = i % 2 === 0 ? 'ArrowDown' : 'ArrowUp'; // every keystroke moves a row (never clamped)
            el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
            if (++i < 20) setTimeout(step, 100);
            else resolve(performance.now() - start);
          };
          step();
        }),
    );
    await page.waitForTimeout(600);
    const final = await activeRow(page);
    const live = await page.evaluate(() => (window as unknown as { __live: Array<{ t: number; text: string }> }).__live);
    test.info().annotations.push({ type: 'live-updates', description: `20 steps in ${burstMs}ms -> ${live.length} update(s)` });
    expect(burstMs).toBeLessThan(6000);
    expect(live.length).toBeGreaterThanOrEqual(1);
    expect(live.length).toBeLessThanOrEqual(2);
    expect(live[live.length - 1]!.text).toContain(final.text);
    for (let i = 1; i < live.length; i++) expect(live[i]!.t - live[i - 1]!.t).toBeGreaterThanOrEqual(170);
  });

  test('live regions are polite only; no assertive or alert roles exist', async ({ page }) => {
    const bad = await page.locator('[aria-live="assertive"], [role="alert"]').count();
    expect(bad).toBe(0);
    const lives = await page.evaluate(() => [...document.querySelectorAll('[aria-live]')].map((e) => e.getAttribute('aria-live')));
    expect(lives.length).toBeGreaterThan(0);
    expect(new Set(lives)).toEqual(new Set(['polite']));
  });

  test('speechSynthesis is OFF by default; S opts in, and cancel() precedes every utterance', async ({ page }) => {
    await expect(page.locator('#speech-toggle')).toHaveText(/Off, Earcons Only/);
    await expect(page.locator('#speech-toggle')).toHaveAttribute('aria-pressed', 'false');
    for (let i = 0; i < 4; i++) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(260);
    }
    expect(await page.evaluate(() => (window as unknown as { __speech: string[] }).__speech)).toEqual([]);
    await expect(page.getByTestId('live-announcer')).not.toHaveText(''); // text still announced politely

    await page.keyboard.press('s');
    await expect(page.locator('#speech-toggle')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#speech-toggle')).toHaveText(/Speech: On/);
    await page.evaluate(() => ((window as unknown as { __speech: string[] }).__speech.length = 0));
    await grid(page).focus();
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('ArrowDown');
      await page.waitForTimeout(300);
    }
    const speech = await page.evaluate(() => (window as unknown as { __speech: string[] }).__speech);
    expect(speech.filter((e) => e === 'speak').length).toBeGreaterThanOrEqual(1);
    speech.forEach((e, i) => {
      if (e === 'speak') expect(speech[i - 1]).toBe('cancel');
    });

    // M mutes speech and audio together.
    await page.keyboard.press('m');
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
    await page.evaluate(() => ((window as unknown as { __speech: string[] }).__speech.length = 0));
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => (window as unknown as { __speech: string[] }).__speech)).filter((e) => e === 'speak')).toEqual([]);
  });

  test('Eyes-Free Challenge Mode (B): source veiled, tree stays operable, reveal restores the culprit line', async ({ page }) => {
    await page.keyboard.press('b');
    await expect(page.getByTestId('eyes-free-curtain')).toBeVisible();
    await expect(page.locator('#eyes-free-toggle')).toHaveAttribute('aria-pressed', 'true');
    // The veiled source is inert: not focusable and not in the accessibility tree.
    expect(await page.locator('.editor-inner').getAttribute('inert')).not.toBeNull();
    await expect(page.getByTestId('active-line-highlight')).toHaveCount(0);

    await grid(page).focus();
    const before = await activeRow(page);
    await page.keyboard.press('ArrowDown');
    expect((await activeRow(page)).id).not.toBe(before.id);
    await expect(page.getByTestId('live-announcer')).not.toHaveText('');

    await page.keyboard.press('b');
    await expect(page.getByTestId('eyes-free-curtain')).toHaveCount(0);
    expect(await page.locator('.editor-inner').getAttribute('inert')).toBeNull();
    const hl = page.getByTestId('active-line-highlight');
    await expect(hl).toBeVisible();
    await expect(page.getByTestId('live-announcer')).toContainText('Culprit');
    // Hunt 1 Run A: the culprit is priceCart, declared on line 11.
    await expect(hl).toHaveAttribute('data-line', '11');
  });

  test('axe: 0 critical/serious violations across landing, active trace, Eyes-Free, TraceLimitExceeded and muted states', async ({ page }) => {
    const all: string[] = [];

    // 2. active trace with hotspot (already running from beforeEach)
    all.push(...(await axeViolations(page, 'active-trace')));

    // 3. Eyes-Free Challenge Mode
    await page.keyboard.press('b');
    await expect(page.getByTestId('eyes-free-curtain')).toBeVisible();
    all.push(...(await axeViolations(page, 'eyes-free')));
    await page.keyboard.press('b');

    // 5. S / M muted state
    await page.keyboard.press('s');
    await page.keyboard.press('m');
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
    all.push(...(await axeViolations(page, 'muted')));

    // 4. TraceLimitExceeded
    await choosePreset(page, PRESET.stressLoop);
    await runTrace(page);
    await expect(page.getByTestId('limit-banner')).toBeVisible();
    all.push(...(await axeViolations(page, 'trace-limit-exceeded')));

    // 1. initial landing (fresh page)
    await page.goto('/?e2e=1');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    all.push(...(await axeViolations(page, 'landing')));

    expect(all).toEqual([]);
  });

  test('prefers-reduced-motion: the sonar redraws at <= 4 Hz without a sweep', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openApp(page);
    const draws = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="sonar-canvas"]')!;
          const g = canvas.getContext('2d')!;
          let frames = 0;
          const original = g.fillRect.bind(g);
          g.fillRect = (...args: [number, number, number, number]) => {
            frames++;
            original(...args);
          };
          setTimeout(() => resolve(frames), 2000);
        }),
    );
    expect(draws).toBeLessThanOrEqual(10); // 4 Hz * 2 s (+ slack), not 120 rAF frames
    expect(draws).toBeGreaterThanOrEqual(4);
    await context.close();
  });
});
