/**
 * The story page around the demo: structure, navigation, command palette, FAQ, the headline that follows the audio,
 * and reduced motion. The demo itself is covered by the AC-mapped suite.
 */
import { expect, test } from '@playwright/test';
import { PRESET, openApp, seriousAxeViolations, summary } from './helpers';

const SECTION_ORDER = ['what', 'who', 'how', 'try', 'keys', 'faq'];

test.describe('Landing page structure', () => {
  test('tells the story in order, with one h1, no skipped heading levels, and the three landmarks', async ({ page }) => {
    await openApp(page);
    const outline = await page.evaluate(() => {
      const heads = [...document.querySelectorAll('h1, h2, h3')].filter((h) => h.closest('[role="dialog"]') === null);
      return {
        levels: heads.map((h) => Number(h.tagName.slice(1))),
        sections: [...document.querySelectorAll('main > section[id]')].map((s) => s.id),
      };
    });
    expect(outline.levels.filter((l) => l === 1)).toHaveLength(1);
    expect(outline.levels[0]).toBe(1);
    outline.levels.forEach((level, i) => {
      if (i > 0) expect(level, `heading ${i} jumps from h${outline.levels[i - 1]} to h${level}`).toBeLessThanOrEqual(outline.levels[i - 1]! + 1);
    });
    expect(outline.sections.filter((s) => SECTION_ORDER.includes(s))).toEqual(SECTION_ORDER);

    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });

  test('the first Tab stop is the skip link, and the hero says what EchoTrace is in plain words', async ({ page }) => {
    await openApp(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    const hero = page.locator('.hero');
    await expect(hero).toContainText('Hear what your code is doing.');
    await expect(hero).toContainText('turns that trail into sound and a live radar');
    await expect(hero.getByRole('button', { name: 'Hear a bug, then its fix' })).toBeVisible();
  });

  test('nav links scroll to their section and move keyboard focus there', async ({ page }) => {
    await openApp(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How it works' }).click();
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('how');
    await expect.poll(() => page.evaluate(() => document.getElementById('how')!.getBoundingClientRect().top), { timeout: 5000 }).toBeLessThan(200);
  });

  test('the key stats give assistive technology the final numbers', async ({ page }) => {
    await openApp(page);
    const text = (await page.locator('#keys .stats').textContent()) ?? '';
    for (const expected of ['5,000', '2,500 ms', '5 MB', '0 bytes']) expect(text).toContain(expected);
  });
});

test.describe('Command palette (Ctrl+K)', () => {
  test('opens from the keyboard, filters, runs an action, and returns focus', async ({ page }) => {
    await openApp(page);
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search and actions' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox')).toBeFocused();
    expect(await seriousAxeViolations(page, 'palette')).toEqual([]);

    await page.keyboard.type('mute');
    await expect(dialog.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  test('can jump to a section and closes with Escape', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: /Search and actions/ }).click();
    const dialog = page.getByRole('dialog', { name: 'Search and actions' });
    await page.keyboard.type('faq');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 5000 }).toBe('faq');

    await page.keyboard.press('Control+k');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });
});

test.describe('Hero and sound tiles run the real engine', () => {
  test('"Hear a bug, then its fix" plays a real A/B run and the headline widens with the audio level', async ({ page }) => {
    await openApp(page);
    await page.locator('#hear-button').click();
    await expect(page.getByTestId('diff-summary')).toBeVisible({ timeout: 20_000 });

    // --amp is the measured loudness of the analyser; it must rise above zero while the run plays.
    let peak = 0;
    let sawSlow = false;
    let sawFixed = false;
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      peak = Math.max(peak, Number(await page.evaluate(() => getComputedStyle(document.querySelector('.hero')!).getPropertyValue('--amp') || '0')));
      const caption = (await page.locator('.hero-caption').textContent()) ?? '';
      if (caption.includes('The slow version')) sawSlow = true;
      if (caption.includes('The fixed version')) sawFixed = true;
      if (await page.locator('#play-button').isEnabled()) break;
      await page.waitForTimeout(50);
    }
    test.info().annotations.push({ type: 'hero-amp-peak', description: peak.toFixed(3) });
    expect(peak).toBeGreaterThan(0.02);
    expect(sawSlow).toBe(true);
    expect(sawFixed).toBe(true);
    const stretch = await page.evaluate(() => getComputedStyle(document.querySelector('.hero-title')!).fontStretch);
    expect(stretch).toMatch(/%$/);
  });

  test('"Hear the climb" plays a chain of nested calls whose pitch rises with every level', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: 'Hear the climb' }).click();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.deepCalls);
    await expect(page.getByTestId('summary')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 }); // playback finished

    const cues = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.map((c) => ({ depth: c.depth, hz: c.baseFrequencyHz, gain: c.gain })));
    const firstHzByDepth = new Map<number, number>();
    for (const c of cues) if (!firstHzByDepth.has(c.depth)) firstHzByDepth.set(c.depth, c.hz);
    const depths = [...firstHzByDepth.keys()].sort((a, b) => a - b);
    expect(depths.length).toBeGreaterThanOrEqual(8);
    for (let i = 1; i < depths.length; i++) {
      expect(firstHzByDepth.get(depths[i]!)!, `depth ${depths[i]} must sound higher than depth ${depths[i - 1]}`).toBeGreaterThan(firstHzByDepth.get(depths[i - 1]!)!);
    }
    expect(cues.every((c) => c.gain > 0)).toBe(true);
    test.info().annotations.push({ type: 'climb-hz', description: depths.map((d) => `d${d}=${Math.round(firstHzByDepth.get(d)!)}`).join(' ') });
    // the sound really played: one cursor event per cue
    expect(await page.evaluate(() => window.__echotrace!.cursorLog.length)).toBe(cues.length);
  });

  test('the "Hear it" buttons run the matching bundled program for real and play it', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: 'Hear the slowdown' }).click();
    await expect(page.getByTestId('summary')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1A);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Hear healthy code' }).click();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1B);
    await expect.poll(async () => (await summary(page)).hotspots, { timeout: 20_000 }).toBe(0);
    await expect(page.locator('#play-button')).toBeEnabled({ timeout: 30_000 });

    await page.getByRole('button', { name: 'Hear it stop' }).click();
    await expect(page.getByTestId('limit-banner')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.stressLoop);
  });
});

test.describe('FAQ and the demo legend', () => {
  test('answers open one at a time and are keyboard operable, with no axe violations', async ({ page }) => {
    await openApp(page);
    const first = page.getByRole('button', { name: 'Is my code sent anywhere?' });
    const second = page.getByRole('button', { name: 'Do I need to install anything?' });
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('Everything runs in your browser.', { exact: false }).first()).toBeVisible();
    await second.focus();
    await page.keyboard.press('Space');
    await expect(second).toHaveAttribute('aria-expanded', 'true');
    await expect(first).toHaveAttribute('aria-expanded', 'false');
    expect(await seriousAxeViolations(page, 'faq-open')).toEqual([]);
  });

  test('the "What am I looking at?" legend explains each panel in plain words', async ({ page }) => {
    await openApp(page);
    const trigger = page.getByRole('button', { name: 'What am I looking at?' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.click();
    for (const name of ['Source code', 'Radial sonar', 'Flame view', 'Call tree']) {
      await expect(page.locator('.legend-body dt', { hasText: name })).toBeVisible();
    }
    expect(await seriousAxeViolations(page, 'legend-open')).toEqual([]);
  });

  test('the story cards pick a bug hunt without running it, and say which one is selected', async ({ page }) => {
    await openApp(page);
    const card = page.getByRole('button', { name: /The runaway loop/ });
    await expect(card).toHaveAttribute('aria-pressed', 'false');
    await card.click();
    await expect(card).toHaveAttribute('aria-pressed', 'true');
    await expect(card).toContainText('Selected');
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt2);
  });
});

test.describe('Reduced motion', () => {
  test('stops every ambient animation and shows the hero as a still picture', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openApp(page);
    const running = await page.evaluate(() => {
      const names = (sel: string): string[] => [...document.querySelectorAll(sel)].map((el) => getComputedStyle(el).animationName);
      return {
        wave: names('.wave svg'),
        title: names('.hero-title'),
        marquee: names('.marquee-inner'),
        beam: names('.console::after'),
        anyRunning: document.getAnimations().filter((a) => a.playState === 'running').length,
      };
    });
    expect([...running.wave, ...running.title, ...running.marquee].every((n) => n === 'none')).toBe(true);
    expect(running.anyRunning).toBe(0);
    await context.close();
  });
});

test.describe('Accessibility of the whole story page', () => {
  test('every section has 0 critical or serious axe violations at desktop and phone width', async ({ page }) => {
    await openApp(page);
    expect(await seriousAxeViolations(page, 'desktop')).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await seriousAxeViolations(page, 'phone')).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the light sliding along the console edge ends inside the console, so it can never widen the page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    // A paused compositor animation does not change scrollWidth, so check the geometry itself:
    // the light's right edge at the END of its travel must not pass the console's right edge.
    const geo = await page.evaluate(() => {
      const consoleEl = document.querySelector('.console')!;
      const anim = document.getAnimations().find((a) => (a as CSSAnimation).animationName === 'beam-run');
      if (!anim) throw new Error('the beam-run animation is not running');
      const keyframes = (anim.effect as KeyframeEffect).getKeyframes();
      const end = /translate(?:X)?\(([-\d.]+)%/.exec(String(keyframes[keyframes.length - 1]!.transform));
      if (!end) throw new Error('beam-run has no translateX end keyframe');
      const light = getComputedStyle(consoleEl, '::after');
      const width = parseFloat(light.width);
      const left = parseFloat(light.left);
      const box = consoleEl.getBoundingClientRect();
      return { lightRight: box.left + left + width + (Number(end[1]) / 100) * width, consoleRight: box.right, travelPct: Number(end[1]) };
    });
    test.info().annotations.push({ type: 'beam-geometry', description: JSON.stringify(geo) });
    expect(geo.lightRight, `the light ends at ${geo.lightRight.toFixed(0)}px, past the console edge at ${geo.consoleRight.toFixed(0)}px`).toBeLessThanOrEqual(geo.consoleRight);
  });
  test('the phone menu opens, lists every section, and its links work from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openApp(page);
    const menu = page.getByRole('button', { name: 'Open menu' });
    await expect(menu).toHaveAttribute('aria-expanded', 'false');
    await menu.click();
    await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    const links = page.getByRole('navigation', { name: 'Main' }).getByRole('link');
    await expect(links).toHaveCount(5);
    await links.nth(3).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 5000 }).toBe('try');
    await expect(page.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});
