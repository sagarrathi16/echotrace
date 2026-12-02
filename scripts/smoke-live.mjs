#!/usr/bin/env node
/**
 * Live smoke test for a deployed EchoTrace (Cloudflare Pages). Exercises the real site, real CDN and real CSP:
 *   node scripts/smoke-live.mjs https://echotrace-7yf.pages.dev      (or: npm run smoke:live -- <url>)
 * Exit code 0 only when every check passes. Needs network access and a Playwright Chromium install.
 */
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';

const base = (process.argv[2] ?? process.env.LIVE_URL ?? '').replace(/\/$/, '');
if (!/^https:\/\//.test(base)) {
  process.stderr.write('Usage: node scripts/smoke-live.mjs https://<your-site>.pages.dev\n');
  process.exit(2);
}

const results = [];
const check = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}\n`);
};

const browser = await chromium.launch();
try {
  // ---- Headers over the wire -------------------------------------------------------------------------------
  const page0 = await (await browser.newContext()).newPage();
  const res = await page0.goto(`${base}/`);
  const h = res.headers();
  check('GET / is HTTP 200', res.status() === 200, String(res.status()));
  check('page CSP has no unsafe-eval and frame-ancestors none', /script-src 'self';/.test(h['content-security-policy'] ?? '') && !/unsafe-eval/.test(h['content-security-policy'] ?? '') && /frame-ancestors 'none'/.test(h['content-security-policy'] ?? ''));
  check('security headers present', h['x-content-type-options'] === 'nosniff' && h['referrer-policy'] === 'no-referrer' && h['cross-origin-opener-policy'] === 'same-origin');
  await page0.context().close();

  // ---- A fresh context is an incognito load ---------------------------------------------------------------
  const context = await browser.newContext();
  const page = await context.newPage();
  const violations = [];
  page.on('console', (m) => {
    if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text().slice(0, 200));
  });
  const requested = [];
  // A request the browser blocks for CSP still raises a `request` event (then fails with "csp"); only requests that were
  // NOT blocked by CSP count as having reached the network.
  const cspBlocked = new Set();
  context.on('request', (r) => requested.push(r.url()));
  context.on('requestfailed', (r) => {
    if (r.failure()?.errorText === 'csp') cspBlocked.add(r.url());
  });

  await page.goto(`${base}/?e2e=1`);
  await page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' }).waitFor();
  // The story page has no engine status; it lives in the workspace toolbar.
  const pill = page.getByTestId('pyodide-pill');
  check('no Python status in the navbar or on the story page', (await pill.count()) === 0);
  {
    // Judge "starts Warming" in a fresh context, straight after opening the workspace; the long-lived page below has warmed by now.
    const c = await browser.newContext();
    const p = await c.newPage();
    await p.goto(`${base}/`);
    await p.locator('#open-workspace').click();
    await p.getByRole('dialog', { name: 'EchoTrace workspace' }).waitFor();
    const first = await p.getByTestId('pyodide-pill').getAttribute('data-state');
    check('Pyodide pill in the workspace starts Warming', first === 'warming', first ?? '');
    await c.close();
  }
  // First paint waits for the script and stylesheet to download, so one sample mostly measures the network.
  // Judge the median of five fresh (cold) loads and report the worst one.
  const fcps = [];
  for (let i = 0; i < 5; i++) {
    const c = await browser.newContext();
    const p = await c.newPage();
    await p.goto(`${base}/`, { waitUntil: 'commit' });
    fcps.push(
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            const read = () => {
              const e = performance.getEntriesByName('first-contentful-paint')[0];
              if (e) resolve(e.startTime);
              return Boolean(e);
            };
            if (!read()) new PerformanceObserver(read).observe({ type: 'paint', buffered: true });
            setTimeout(() => resolve(Infinity), 15_000);
          }),
      ),
    );
    await c.close();
  }
  fcps.sort((x, y) => x - y);
  check('FCP median of 5 cold loads < 2000 ms', fcps[2] < 2000, `median ${fcps[2].toFixed(0)} ms, best ${fcps[0].toFixed(0)} ms, worst ${fcps[4].toFixed(0)} ms`);
  // ---- JS/TS AST Worker under the Worker CSP ---------------------------------------------------------------
  // The demo lives in the full-window workspace; open it from the story page the way a visitor does.
  await page.locator('#open-workspace').click();
  await page.getByRole('dialog', { name: 'EchoTrace workspace' }).waitFor();
  check('the workspace opens full window with #workspace in the URL', new URL(page.url()).hash === '#workspace' && (await page.getByRole('dialog', { name: 'EchoTrace workspace' }).boundingBox())?.width === page.viewportSize().width);
  await page.locator('#run-button').click();
  await page.getByTestId('summary').waitFor({ timeout: 20_000 });
  const workerMs = Number(await page.getByTestId('run-status').getAttribute('data-worker-ms'));
  const hotspots = Number(await page.getByTestId('summary').getAttribute('data-hotspots'));
  check('Hunt 1 traces in < 100 ms with a hotspot', workerMs < 100 && hotspots > 0, `${workerMs} ms, ${hotspots} hotspots`);

  // ---- Circuit breaker ------------------------------------------------------------------------------------
  await page.locator('#preset-select').selectOption('stress-loop');
  await page.locator('#run-button').click();
  await page.getByTestId('limit-banner').waitFor({ timeout: 10_000 });
  const events = Number(await page.getByTestId('summary').getAttribute('data-events'));
  check('while (true) halts at <= 5000 steps with TraceLimitExceeded', events <= 5000, `${events} steps`);

  // ---- Worker isolation, judged by the real network --------------------------------------------------------
  await page.locator('#preset-select').selectOption('hunt1-a');
  await page.locator('#code-input').fill(`
const out = [];
for (const [n, f] of [
  ['fetch', () => fetch('https://example.invalid/a')],
  ['xhr', () => { const x = new XMLHttpRequest(); x.open('GET', 'https://example.invalid/b'); x.send(); }],
  ['ws', () => new WebSocket('wss://example.invalid/c')],
  ['import', () => Function('return import("https://example.invalid/d.js")')().catch(() => {})],
]) { try { f(); out.push(n + ':ESCAPED'); } catch (e) { out.push(n + ':blocked'); } }
throw new Error(out.join(','));
`);
  await page.locator('#run-button').click();
  await page.getByTestId('user-error').waitFor({ timeout: 10_000 });
  const err = (await page.getByTestId('user-error').textContent()) ?? '';
  await page.waitForTimeout(1500);
  const attempted = requested.filter((u) => u.includes('example.invalid'));
  const escaped = attempted.filter((u) => !cspBlocked.has(u));
  check(
    'JS Worker escape attempts blocked, 0 requests reach the network (obfuscated import() is blocked by CSP)',
    /fetch:blocked/.test(err) && /xhr:blocked/.test(err) && /ws:blocked/.test(err) && escaped.length === 0 && attempted.every((u) => cspBlocked.has(u)),
    `${attempted.length} attempted, ${cspBlocked.size} blocked by CSP, ${escaped.length} reached the network`,
  );

  // ---- Pyodide really loads through the CSP ---------------------------------------------------------------
  await pill.waitFor();
  await page.waitForFunction(() => ['ready', 'offline'].includes(document.querySelector('[data-testid="pyodide-pill"]')?.getAttribute('data-state') ?? ''), null, { timeout: 120_000 });
  const state = await pill.getAttribute('data-state');
  check('Pyodide reaches Ready (CDN allowed by CSP)', state === 'ready', state ?? '');
  if (state === 'ready') {
    await page.locator('#preset-select').selectOption('hunt2');
    await page.locator('#run-button').click();
    await page.getByTestId('limit-banner').waitFor({ timeout: 15_000 });
    const pyEvents = Number(await page.getByTestId('summary').getAttribute('data-events'));
    check('Python infinite spiral halts at <= 5000 steps', pyEvents <= 5000, `${pyEvents} steps`);
  }

  // ---- Compare previous run, large profile, axe -----------------------------------------------------------
  await page.locator('#preset-select').selectOption('hunt1-a');
  await page.locator('#run-button').click();
  await page.waitForFunction(() => !document.querySelector('#run-button')?.disabled);
  await page.locator('#code-input').fill('function f(){ for (let i = 0; i < 3; i++) {} }\nf();\n');
  await page.locator('#run-button').click();
  await page.waitForFunction(() => !document.querySelector('#compare-previous-button')?.disabled, null, { timeout: 10_000 });
  check('Compare previous run vs current is available after two runs', true);

  // ---- The "Hear the climb" button plays nested calls whose pitch rises with depth ---------------------------
  await page.keyboard.press('Escape'); // back to the story page, where the button lives
  await page.getByRole('dialog', { name: 'EchoTrace workspace' }).waitFor({ state: 'hidden' });
  check('Escape closes the workspace and removes #workspace', new URL(page.url()).hash === '');
  await page.getByRole('button', { name: 'Hear the climb' }).click();
  await page.waitForFunction(() => (window.__echotrace?.lastSchedule?.cues ?? []).some((c) => c.depth >= 7), null, { timeout: 30_000 });
  const climb = await page.evaluate(() => {
    const first = new Map();
    for (const c of window.__echotrace.lastSchedule.cues) if (!first.has(c.depth)) first.set(c.depth, c.baseFrequencyHz);
    const depths = [...first.keys()].sort((a, b) => a - b);
    return { depths: depths.length, hz: depths.map((d) => Math.round(first.get(d))), rising: depths.every((d, i) => i === 0 || first.get(d) > first.get(depths[i - 1])) };
  });
  check('Hear the climb: 8+ levels, each one higher in pitch', climb.depths >= 8 && climb.rising, climb.hz.join(' < '));

  const axeNow = async () => {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.effect?.getTiming().iterations === Infinity || a.playState !== 'running'));
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
    return axe.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious').map((v) => v.id);
  };
  const badStory = await axeNow();
  check('axe: 0 critical/serious violations on the live story page', badStory.length === 0, badStory.join(','));
  await page.locator('#open-workspace').click();
  await page.getByRole('dialog', { name: 'EchoTrace workspace' }).waitFor();
  check('the climb is waiting in the workspace', (await page.locator('#preset-select').inputValue()) === 'deep-calls');
  const badWorkspace = await axeNow();
  check('axe: 0 critical/serious violations in the live workspace', badWorkspace.length === 0, badWorkspace.join(','));

  check('no CSP violations in the console', violations.length === 0, violations[0] ?? '');
  const external = [...new Set(requested.map((u) => new URL(u).hostname))].filter((host) => !host.endsWith('pages.dev') && host !== 'cdn.jsdelivr.net' && host !== 'example.invalid');
  check('only the app origin and the Pyodide CDN were contacted', external.length === 0, external.join(','));
} catch (err) {
  check('smoke run completed without an unexpected error', false, String(err).split('\n').slice(0, 14).join(' | ').slice(0, 900));
} finally {
  await browser.close();
}

const failed = results.filter((r) => !r.ok);
process.stdout.write(`\n${results.length - failed.length}/${results.length} checks passed against ${base}\n`);
process.exit(failed.length === 0 ? 0 : 1);
