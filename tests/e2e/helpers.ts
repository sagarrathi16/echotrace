import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';

export const PRESET = {
  hunt1A: 'hunt1-a',
  hunt1B: 'hunt1-b',
  hunt2: 'hunt2',
  hunt3: 'hunt3',
  ts: 'ts',
  deepCalls: 'deep-calls',
  stressLoop: 'stress-loop',
  stressRegex: 'stress-regex',
} as const;

/** The story page (the landing), with the workspace closed. */
export async function openLanding(page: Page, e2e = true): Promise<void> {
  await page.goto(e2e ? '/?e2e=1' : '/');
  await expect(page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' })).toBeVisible();
}

/** The full-window workspace (a direct load of /#workspace), where the demo and every control live. */
export async function openApp(page: Page, e2e = true): Promise<void> {
  await page.goto(e2e ? '/?e2e=1#workspace' : '/#workspace');
  await expect(workspace(page)).toBeVisible();
}

export function workspace(page: Page) {
  return page.getByRole('dialog', { name: 'EchoTrace workspace' });
}

export async function choosePreset(page: Page, id: string): Promise<void> {
  await page.locator('#preset-select').selectOption(id);
}

export type ViewName = 'Sonar' | 'Flame view' | 'Compare' | 'Transcript' | 'Open a file' | 'Guide';

/** The workspace's view tabs (the panel beside the call tree). */
export function viewTab(page: Page, name: ViewName) {
  return page.getByRole('tablist', { name: 'Views' }).getByRole('tab', { name, exact: true });
}

/** Show one of the workspace views in the tab panel, as a user would: by clicking its tab. */
export async function showView(page: Page, name: ViewName): Promise<void> {
  await viewTab(page, name).click();
  await expect(viewTab(page, name)).toHaveAttribute('aria-selected', 'true');
}

/** Click Run and wait for the run to settle (button re-enabled). Returns wall-clock ms. */
export async function runTrace(page: Page, timeoutMs = 20_000): Promise<number> {
  const started = Date.now();
  await page.locator('#run-button').click();
  await expect(page.locator('#run-button')).toBeEnabled({ timeout: timeoutMs });
  await expect(page.getByTestId('run-status')).not.toHaveText(/Tracing/, { timeout: timeoutMs });
  return Date.now() - started;
}

export async function pyodideState(page: Page, timeoutMs = 90_000): Promise<'ready' | 'offline'> {
  const pill = page.getByTestId('pyodide-pill');
  await expect(pill).toHaveAttribute('data-state', /ready|offline/, { timeout: timeoutMs });
  return (await pill.getAttribute('data-state')) as 'ready' | 'offline';
}

export async function summary(page: Page): Promise<{ text: string; halted: boolean; hotspots: number; events: number }> {
  const el = page.getByTestId('summary');
  await expect(el).toBeVisible();
  return {
    text: (await el.textContent()) ?? '',
    halted: (await el.getAttribute('data-halted')) === 'true',
    hotspots: Number(await el.getAttribute('data-hotspots')),
    events: Number(await el.getAttribute('data-events')),
  };
}

export async function restarts(page: Page): Promise<number> {
  return Number(await page.getByTestId('restart-count').getAttribute('data-restarts'));
}

/** Requests that left the page (page + workers) toward anything but the app origin. */
export function trackExternalRequests(page: Page): { urls: string[] } {
  const urls: string[] = [];
  page.context().on('request', (req) => {
    const u = new URL(req.url());
    if (u.hostname !== '127.0.0.1' && u.hostname !== 'localhost' && u.protocol.startsWith('http')) urls.push(req.url());
    if (u.protocol === 'ws:' || u.protocol === 'wss:') urls.push(req.url());
  });
  return { urls };
}

export interface GridRow {
  id: string;
  level: number;
  pos: number;
  size: number;
  expanded: string | null;
  line: number;
  hotspot: boolean;
  active: boolean;
  frame: string;
  ticks: number;
  status: string;
}

/** Every rendered row of the role="treegrid", with the cells parsed. */
export async function readRows(page: Page): Promise<GridRow[]> {
  return page.evaluate(() => {
    const grid = document.querySelector('[role="treegrid"]')!;
    const activeId = grid.getAttribute('aria-activedescendant');
    return [...grid.querySelectorAll('[role="row"][aria-level]')].map((r) => {
      const cells = r.querySelectorAll('[role="gridcell"]');
      return {
        id: r.id,
        level: Number(r.getAttribute('aria-level')),
        pos: Number(r.getAttribute('aria-posinset')),
        size: Number(r.getAttribute('aria-setsize')),
        expanded: r.getAttribute('aria-expanded'),
        line: Number(r.getAttribute('data-line')),
        hotspot: r.classList.contains('tg-hotspot'),
        active: r.id === activeId,
        frame: (cells[0]?.textContent ?? '').replace(/^[▾▸·]/, '').trim(),
        // cells: Frame, Line, Depth, Hotspot / Ticks, Status
        ticks: Number(/(\d+) ticks?/.exec(cells[3]?.textContent ?? '')?.[1] ?? Number.NaN),
        status: (cells[4]?.textContent ?? '').trim(),
      };
    });
  });
}

export async function activeRow(page: Page): Promise<GridRow> {
  const row = (await readRows(page)).find((r) => r.active);
  if (!row) throw new Error('treegrid has no active row');
  return row;
}

/** Wait until every finite CSS/WAAPI animation (motion fades, drawer slide) has finished, so axe sees the resting state. */
export async function settleAnimations(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => {
      const timing = a.effect?.getTiming();
      return timing?.iterations === Infinity || a.playState !== 'running';
    }),
  );
}

/** Critical or serious axe violations as readable strings (empty when clean). */
export async function seriousAxeViolations(page: Page, label: string): Promise<string[]> {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
    .analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `[${label}] ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

/** Canvas pixels that match the radar spectrum-bar color (#b8ffe0); 0 means the radar is flat. */
export async function spectrumPixels(page: Page): Promise<number> {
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

/** A V8-shaped .cpuprofile whose samples mostly land on one hot function (`findProduct`). */
export function cpuProfileText(nodeCount: number, sampleCount: number): string {
  const nodes: unknown[] = [
    { id: 1, callFrame: { functionName: '(root)', scriptId: '0', url: '', lineNumber: -1, columnNumber: -1 }, hitCount: 0, children: [2] },
    { id: 2, callFrame: { functionName: 'checkout', scriptId: '1', url: 'file:///app/src/checkout.js', lineNumber: 9, columnNumber: 1 }, hitCount: 0, children: [3] },
    { id: 3, callFrame: { functionName: 'findProduct', scriptId: '1', url: 'file:///app/src/catalog.js', lineNumber: 41, columnNumber: 3 }, hitCount: 0, children: [] },
  ];
  const kids: number[] = [];
  for (let i = 4; i <= nodeCount; i++) {
    kids.push(i);
    nodes.push({
      id: i,
      callFrame: { functionName: `helper${i}`, scriptId: '2', url: `file:///app/node_modules/some-package/lib/module-number-${i}/index.js`, lineNumber: i % 500, columnNumber: 2 },
      hitCount: 0,
      children: [],
    });
  }
  (nodes[0] as { children: number[] }).children.push(...kids);
  const samples: number[] = [];
  const timeDeltas: number[] = [];
  for (let s = 0; s < sampleCount; s++) {
    samples.push(s % 10 < 7 ? 3 : 4 + (s % Math.max(1, nodeCount - 3)));
    timeDeltas.push(1000 + (s % 7));
  }
  return JSON.stringify({ nodes, startTime: 0, endTime: sampleCount * 1000, samples, timeDeltas });
}
