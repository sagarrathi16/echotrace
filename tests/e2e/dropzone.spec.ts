import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { PRESET, choosePreset, openApp, pyodideState, runTrace, showView, summary, trackExternalRequests } from './helpers';

const zone = (page: Page) => page.getByTestId('profile-dropzone');
const fileInput = (page: Page) => page.getByTestId('profile-file-input');

/** A V8-shaped .cpuprofile whose samples mostly land on one hot function. */
function cpuProfile(nodeCount: number, sampleCount: number): string {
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

const CHROME_TRACE = JSON.stringify({
  traceEvents: [
    { ph: 'X', name: 'checkout', ts: 0, dur: 90_000, pid: 1, tid: 1 },
    { ph: 'X', name: 'findProduct', ts: 1000, dur: 80_000, pid: 1, tid: 1 },
    { ph: 'X', name: 'render', ts: 91_000, dur: 4000, pid: 1, tid: 1 },
  ],
});

const NODE_LOG = `RangeError: Maximum call stack size exceeded\n${'    at spiral (/app/a.js:2:10)\n'.repeat(12)}    at Object.<anonymous> (/app/a.js:5:1)\n`;

const PY_LOG = [
  'Traceback (most recent call last):',
  '  File "app.py", line 9, in <module>',
  '    run()',
  ...Array.from({ length: 10 }, () => ['  File "app.py", line 3, in spiral', '    spiral()']).flat(),
  'RecursionError: maximum recursion depth exceeded',
].join('\n');

async function pasteText(page: Page, text: string): Promise<void> {
  await zone(page).evaluate((el, value) => {
    const data = new DataTransfer();
    data.setData('text/plain', value);
    el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
}

async function dropFile(page: Page, name: string, text: string): Promise<void> {
  await zone(page).evaluate(
    (el, args) => {
      const data = new DataTransfer();
      data.items.add(new File([args.text], args.name, { type: 'text/plain' }));
      for (const type of ['dragenter', 'dragover', 'drop']) {
        el.dispatchEvent(new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true }));
      }
    },
    { name, text },
  );
}

async function axeSeriousOrWorse(page: Page, label: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return results.violations
    .filter((v) => v.impact === 'critical' || v.impact === 'serious')
    .map((v) => `[${label}] ${v.id} (${v.impact}): ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('ProfileDropzone: local drag-drop, paste and file picker (REQ-06.1)', () => {
  test.beforeEach(async ({ page }) => {
    // Keep the run offline and fast; Pyodide's own warm-up is not what these tests measure.
    await page.route('https://cdn.jsdelivr.net/**', (route) => route.abort());
    await openApp(page);
    await showView(page, 'Open a file');
  });

  test('imports a V8 .cpuprofile through the file picker and shows it read-only', async ({ page }) => {
    await fileInput(page).setInputFiles({ name: 'slow-checkout.cpuprofile', mimeType: 'application/json', buffer: Buffer.from(cpuProfile(60, 4000)) });
    await expect(page.getByTestId('import-status')).toContainText('Imported slow-checkout.cpuprofile');
    await expect(page.getByTestId('import-error')).toHaveCount(0);
    await expect(page.locator('#language-select')).toHaveValue('cpuprofile');
    await expect(page.locator('#language-select')).toBeDisabled();
    await expect(page.locator('#code-input')).toHaveAttribute('readonly', '');
    await expect(page.getByTestId('editor-note')).toContainText('line numbers belong to the profiled script');
    await expect(page.locator('#preset-select option[value="import"]')).toHaveText('Imported: slow-checkout.cpuprofile');

    const s = await summary(page);
    expect(s.hotspots).toBeGreaterThan(0);
    await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'findProduct' }).first()).toBeVisible();
    await expect(page.getByTestId('run-status')).toContainText('profile parsed in the main thread (no Worker)');
    await expect(page.getByTestId('active-line-highlight')).toHaveCount(0);
  });

  test('imports Chrome Trace JSON by drag and drop and highlights the drop target while dragging', async ({ page }) => {
    await zone(page).evaluate((el) => {
      const data = new DataTransfer();
      el.dispatchEvent(new DragEvent('dragenter', { dataTransfer: data, bubbles: true, cancelable: true }));
    });
    await expect(zone(page)).toHaveAttribute('data-over', 'true');
    await zone(page).evaluate((el) => {
      el.dispatchEvent(new DragEvent('dragleave', { bubbles: true, cancelable: true }));
    });
    await expect(zone(page)).toHaveAttribute('data-over', 'false');

    await dropFile(page, 'trace.json', CHROME_TRACE);
    await expect(page.getByTestId('import-status')).toContainText('Chrome Trace JSON');
    await expect(page.locator('#language-select')).toHaveValue('chrometrace');
    await expect(page.getByTestId('editor-note')).toContainText('Chrome Trace');
    await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'findProduct' }).first()).toBeVisible();
    await expect(zone(page)).toHaveAttribute('data-over', 'false');
  });

  test('imports a pasted Node stack-trace log and flags the runaway recursion', async ({ page }) => {
    await pasteText(page, NODE_LOG);
    await expect(page.getByTestId('import-status')).toContainText('Stack-trace log');
    await expect(page.locator('#language-select')).toHaveValue('stacklog');
    await expect(page.getByTestId('editor-note')).toContainText('stack-trace log');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
    await expect(page.getByTestId('trace-treegrid').getByRole('row').filter({ hasText: 'spiral' }).first()).toBeVisible();
  });

  test('imports a Python traceback pasted anywhere on the page, and Run parses it again', async ({ page }) => {
    await page.getByRole('heading', { name: 'EchoTrace workspace' }).click();
    await page.evaluate((text) => {
      const data = new DataTransfer();
      data.setData('text/plain', text);
      document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    }, PY_LOG);
    await expect(page.getByTestId('import-status')).toContainText('Stack-trace log');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);

    await runTrace(page);
    await expect(page.getByTestId('run-status')).toContainText('profile parsed in the main thread (no Worker)');
    expect((await summary(page)).hotspots).toBeGreaterThan(0);
  });

  test('does not hijack paste while the user is typing in the editor', async ({ page }) => {
    await choosePreset(page, PRESET.hunt1A);
    await page.locator('#code-input').focus();
    await page.evaluate(() => {
      const data = new DataTransfer();
      data.setData('text/plain', 'RangeError: x\n    at f (/a.js:1:1)');
      document.querySelector('#code-input')!.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    });
    await expect(page.getByTestId('import-status')).toHaveText('');
    await expect(page.locator('#language-select')).toHaveValue('javascript');
  });

  test('parses a profile larger than 1 MB and keeps the tree within 5000 nodes', async ({ page }) => {
    const text = cpuProfile(4000, 80_000);
    const bytes = Buffer.byteLength(text);
    expect(bytes).toBeGreaterThan(1_000_000);
    expect(bytes).toBeLessThan(5 * 1024 * 1024);

    await fileInput(page).setInputFiles({ name: 'big.cpuprofile', mimeType: 'application/json', buffer: Buffer.from(text) });
    await expect(page.getByTestId('import-status')).toContainText(`${bytes.toLocaleString('en-US')} bytes`, { timeout: 20_000 });
    const s = await summary(page);
    expect(s.hotspots).toBeGreaterThan(0);
    const rows = await page.locator('[role="treegrid"] [role="row"][aria-level]').count();
    expect(rows).toBeLessThanOrEqual(5000);
    await expect(page.getByTestId('active-frame')).toBeVisible();
  });

  test('malformed input shows an accessible alert and leaves the previous trace in place', async ({ page }) => {
    await choosePreset(page, PRESET.hunt1A);
    await runTrace(page);
    const before = await summary(page);

    await pasteText(page, '{"nodes": [1, 2,');
    const alert = page.getByRole('alert').filter({ hasText: 'Import failed' });
    await expect(alert).toBeVisible();
    await expect(alert).toHaveAttribute('data-testid', 'import-error');
    expect((await summary(page)).text).toBe(before.text);
    await expect(page.locator('#language-select')).toHaveValue('javascript');

    await pasteText(page, 'just some prose\nand no frames');
    await expect(alert).toContainText('No stack frames');

    await pasteText(page, NODE_LOG);
    await expect(page.getByTestId('import-error')).toHaveCount(0);
    await expect(page.getByTestId('import-status')).toContainText('Imported pasted text');
  });

  test('rejects a file over 5 MiB before reading it', async ({ page }) => {
    await fileInput(page).setInputFiles({ name: 'huge.cpuprofile', mimeType: 'application/json', buffer: Buffer.alloc(5 * 1024 * 1024 + 1, 'x') });
    await expect(page.getByTestId('import-error')).toContainText('huge.cpuprofile');
    await expect(page.getByTestId('import-error')).toContainText('5 MiB');
    await expect(page.getByTestId('import-status')).toHaveText('');
  });

  test('is keyboard operable: the drop box and the file button take focus', async ({ page }) => {
    await zone(page).focus();
    await expect(zone(page)).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Choose a file' })).toBeFocused();
  });

  test('choosing a Bug Hunt after an import clears it and makes the editor editable again', async ({ page }) => {
    await pasteText(page, NODE_LOG);
    await expect(page.locator('#code-input')).toHaveAttribute('readonly', '');
    await choosePreset(page, PRESET.hunt1A);
    await expect(page.locator('#preset-select option[value="import"]')).toHaveCount(0);
    await expect(page.locator('#code-input')).not.toHaveAttribute('readonly', '');
    await expect(page.getByTestId('import-status')).toHaveText('');
    await runTrace(page);
    expect((await summary(page)).text).toContain('priceCart');
  });

  test('makes 0 outbound requests while importing every format', async ({ page }) => {
    await pyodideState(page);
    const external = trackExternalRequests(page);
    await dropFile(page, 'a.cpuprofile', cpuProfile(40, 2000));
    await expect(page.getByTestId('import-status')).toContainText('V8 .cpuprofile');
    await dropFile(page, 'trace.json', CHROME_TRACE);
    await expect(page.getByTestId('import-status')).toContainText('Chrome Trace');
    await pasteText(page, NODE_LOG);
    await expect(page.getByTestId('import-status')).toContainText('Stack-trace log');
    await pasteText(page, PY_LOG);
    await expect(page.getByTestId('import-status')).toContainText('Stack-trace log');
    await page.waitForTimeout(500);
    expect(external.urls).toEqual([]);
  });

  test('has no critical or serious axe violations in the opened workspace, success and error states', async ({ page }) => {
    const found: string[] = [];
    found.push(...(await axeSeriousOrWorse(page, 'workspace-start')));
    await pasteText(page, NODE_LOG);
    await expect(page.getByTestId('import-status')).toContainText('Imported');
    found.push(...(await axeSeriousOrWorse(page, 'imported')));
    await pasteText(page, '{"nodes": [1, 2,');
    await expect(page.getByTestId('import-error')).toBeVisible();
    found.push(...(await axeSeriousOrWorse(page, 'import-error')));
    expect(found).toEqual([]);
  });
});
