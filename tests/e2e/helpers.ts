import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const PRESET = {
  hunt1A: 'hunt1-a',
  hunt1B: 'hunt1-b',
  hunt2: 'hunt2',
  hunt3: 'hunt3',
  ts: 'ts',
  stressLoop: 'stress-loop',
  stressRegex: 'stress-regex',
} as const;

export async function openApp(page: Page, e2e = true): Promise<void> {
  await page.goto(e2e ? '/?e2e=1' : '/');
  await expect(page.getByRole('heading', { level: 1, name: 'EchoTrace: Acoustic Code Sonar' })).toBeVisible();
}

export async function choosePreset(page: Page, id: string): Promise<void> {
  await page.locator('#preset-select').selectOption(id);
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
