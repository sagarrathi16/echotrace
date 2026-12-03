/**
 * The story page around the demo: structure, navigation, command palette, FAQ, the headline that follows the audio,
 * and reduced motion. The demo itself is covered by the AC-mapped suite.
 */
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, openLanding, seriousAxeViolations, showView, summary, workspace } from './helpers';

const SECTION_ORDER = ['what', 'who', 'how', 'try', 'keys', 'faq'];

test.describe('Landing page structure', () => {
  test('tells the story in order, with one h1, no skipped heading levels, and the three landmarks', async ({ page }) => {
    await openLanding(page);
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
    await openLanding(page);
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
    const hero = page.locator('.hero');
    await expect(hero).toContainText('Hear what your code is doing.');
    await expect(hero).toContainText('turns that trail into sound and a live radar');
    await expect(hero.getByRole('button', { name: 'Hear a bug, then its fix' })).toBeVisible();
    // the way into the workspace and the upload live in the Try-it section, not in the hero
    await expect(hero.getByRole('button', { name: 'Open the workspace' })).toHaveCount(0);
    await expect(hero.getByRole('button', { name: 'Upload a file' })).toHaveCount(0);
    await expect(page.locator('#try').getByRole('button', { name: 'Open the workspace' })).toBeVisible();
    await expect(page.locator('#try').getByRole('button', { name: 'Upload a file' })).toBeVisible();
    // and the navbar carries no engine status
    await expect(page.getByRole('banner').getByTestId('pyodide-pill')).toHaveCount(0);
  });

  test('nav links scroll to their section and move keyboard focus there', async ({ page }) => {
    await openLanding(page);
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'How it works' }).click();
    await expect.poll(() => page.evaluate(() => document.activeElement?.id)).toBe('how');
    await expect.poll(() => page.evaluate(() => document.getElementById('how')!.getBoundingClientRect().top), { timeout: 5000 }).toBeLessThan(200);
  });

  test('the key stats give assistive technology the final numbers', async ({ page }) => {
    await openLanding(page);
    const text = (await page.locator('#keys .stats').textContent()) ?? '';
    for (const expected of ['5,000', '2,500 ms', '5 MB', '0 bytes']) expect(text).toContain(expected);
  });
});

test.describe('Command palette (Ctrl+K)', () => {
  test('opens from the keyboard, filters, runs an action, and returns focus', async ({ page }) => {
    await openLanding(page);
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search and actions' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('combobox')).toBeFocused();
    expect(await seriousAxeViolations(page, 'palette')).toEqual([]);

    await page.keyboard.type('mute');
    await expect(dialog.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    // the choice is app state, so it is waiting in the workspace
    await page.locator('#open-workspace').click();
    await expect(workspace(page)).toBeVisible();
    await expect(page.locator('#mute-toggle')).toHaveAttribute('aria-pressed', 'true');
  });

  test('"Open the workspace" is an action, and from inside the workspace a Go-to action closes it and scrolls the story page', async ({ page }) => {
    await openApp(page);
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog', { name: 'Search and actions' });
    await expect(dialog).toBeVisible();
    await page.keyboard.type('faq');
    await page.keyboard.press('Enter');
    await expect(workspace(page)).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.id), { timeout: 5000 }).toBe('faq');
    await page.keyboard.press('Control+k');
    await page.keyboard.type('open the workspace');
    await page.keyboard.press('Enter');
    await expect(workspace(page)).toBeVisible();
  });

  test('can jump to a section and closes with Escape', async ({ page }) => {
    await openLanding(page);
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
    await openLanding(page);
    await page.locator('#hear-button').click();

    // --amp is the measured loudness of the analyser; it must rise above zero while the run plays.
    let peak = 0;
    let sawSlow = false;
    let sawFixed = false;
    const deadline = Date.now() + 40_000;
    while (Date.now() < deadline) {
      peak = Math.max(peak, Number(await page.evaluate(() => getComputedStyle(document.querySelector('.hero')!).getPropertyValue('--amp') || '0')));
      const caption = (await page.locator('.hero-caption').textContent()) ?? '';
      if (caption.includes('The slow version')) sawSlow = true;
      if (caption.includes('The fixed version')) sawFixed = true;
      if (caption.includes('That was a real run')) break;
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
    await openLanding(page);
    await page.getByRole('button', { name: 'Hear the climb' }).click();
    await expect.poll(() => page.evaluate(() => window.__echotrace?.lastSchedule?.cues.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(0);
    const total = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.length);
    // playback finished when every cue has produced its cursor event
    await expect.poll(() => page.evaluate(() => window.__echotrace!.cursorLog.length), { timeout: 40_000 }).toBe(total);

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

    // the same run is waiting in the workspace
    await page.locator('#open-workspace').click();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.deepCalls);
    await expect(page.getByTestId('summary')).toBeVisible();
  });

  test('the "Hear it" buttons run the matching bundled program for real and play it', async ({ page }) => {
    await openLanding(page);
    // What the page played is read from the diagnostics hook; what it ran is checked in the workspace afterwards.
    const played = async (): Promise<{ cues: number; hot: number; halt: boolean }> => {
      await expect.poll(() => page.evaluate(() => window.__echotrace?.lastSchedule?.cues.length ?? 0), { timeout: 20_000 }).toBeGreaterThan(0);
      const total = await page.evaluate(() => window.__echotrace!.lastSchedule!.cues.length);
      await expect.poll(() => page.evaluate(() => window.__echotrace!.cursorLog.length), { timeout: 40_000 }).toBe(total);
      return page.evaluate(() => {
        const cues = window.__echotrace!.lastSchedule!.cues;
        return { cues: cues.length, hot: cues.filter((c) => c.timbre === 'sawtooth' && !c.isHaltChime).length, halt: cues.some((c) => c.isHaltChime) };
      });
    };
    const reset = () => page.evaluate(() => { window.__echotrace!.lastSchedule = null; });

    await page.getByRole('button', { name: 'Hear the slowdown' }).click();
    const slow = await played();
    expect(slow.hot).toBeGreaterThan(0);
    await page.locator('#open-workspace').click();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.hunt1A);
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
    await page.getByRole('button', { name: 'Close workspace' }).click();
    await expect(workspace(page)).toBeHidden();

    await reset();
    await page.getByRole('button', { name: 'Hear healthy code' }).click();
    const healthy = await played();
    expect(healthy.hot).toBe(0);

    await reset();
    await page.getByRole('button', { name: 'Hear it stop' }).click();
    const stop = await played();
    expect(stop.halt).toBe(true);
    await page.locator('#open-workspace').click();
    await expect(page.getByTestId('limit-banner')).toBeVisible();
    await expect(page.locator('#preset-select')).toHaveValue(PRESET.stressLoop);
  });
});

test.describe('FAQ and the demo legend', () => {
  test('answers open one at a time and are keyboard operable, with no axe violations', async ({ page }) => {
    await openLanding(page);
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

  test('the Guide view explains each part of the workspace in plain words and lists the keys', async ({ page }) => {
    await openApp(page);
    await showView(page, 'Guide');
    await expect(page.getByRole('heading', { name: 'What am I looking at?' })).toBeVisible();
    for (const name of ['Sound track', 'Source code', 'Call tree', 'Radial sonar', 'Flame view']) {
      await expect(page.locator('.legend-body dt', { hasText: name })).toBeVisible();
    }
    await expect(page.locator('.legend-body')).toContainText('does not point at the bug');
    await expect(page.locator('.ws-keys')).toContainText('Run the trace');
    await expect(page.locator('.ws-keys')).toContainText('the previous or next view');
    expect(await seriousAxeViolations(page, 'guide')).toEqual([]);
  });

  test('picking a program does not run it: the Finding pane names it and says what to listen for', async ({ page }) => {
    await openApp(page);
    await expect(page.locator('.finding-program')).toHaveText('The slow shopping cart');
    await choosePreset(page, PRESET.hunt2);
    await expect(page.locator('.finding-program')).toHaveText('The runaway Python loop');
    await expect(page.getByTestId('hunt-brief')).toHaveText('Unbounded recursion climbs the scale until the circuit breaker halts it with a descending chime.');
    await expect(page.getByTestId('summary')).toHaveCount(0);
    await expect(page.locator('#preset-select option:checked')).toHaveText(/^Hunt 2: /);
  });
});

test.describe('Reduced motion', () => {
  test('stops every ambient animation and shows the hero as a still picture', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await openLanding(page);
    const running = await page.evaluate(() => {
      const names = (sel: string): string[] => [...document.querySelectorAll(sel)].map((el) => getComputedStyle(el).animationName);
      return {
        wave: names('.wave svg'),
        title: names('.hero-title'),
        marquee: names('.marquee-inner'),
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
    await openLanding(page);
    expect(await seriousAxeViolations(page, 'desktop')).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await seriousAxeViolations(page, 'phone')).toEqual([]);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test('the phone menu opens, lists every section, and its links work from the keyboard', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openLanding(page);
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
