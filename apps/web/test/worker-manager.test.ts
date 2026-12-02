import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RunFailure } from '../src/workers/protocol';
import type { PyodideStatus, RunRequest, WorkerResponse } from '../src/workers/protocol';
import { COOPERATIVE_TIMEOUT_MS, GuardedWorker, MAX_STEPS, WATCHDOG_MS } from '../src/workers/worker-manager';

/** Minimal stand-in for a Web Worker: records messages and lets the test play the Worker's part. */
class FakeWorker {
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly posted: unknown[] = [];
  terminated = false;

  postMessage(message: unknown): void {
    this.posted.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  reply(message: WorkerResponse): void {
    this.onmessage?.({ data: message } as MessageEvent<WorkerResponse>);
  }

  lastRun(): RunRequest {
    const runs = this.posted.filter((m): m is RunRequest => (m as { type?: string }).type === 'run');
    return runs[runs.length - 1]!;
  }
}

function setup(kind: 'javascript' | 'python' = 'javascript') {
  const workers: FakeWorker[] = [];
  const guarded = new GuardedWorker(
    () => {
      const w = new FakeWorker();
      workers.push(w);
      return w as unknown as Worker;
    },
    kind,
  );
  return { guarded, workers };
}

describe('GuardedWorker watchdog (REQ-02.2)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('uses the spec limits: 2500 ms watchdog, 5000 steps, shorter cooperative deadline', () => {
    expect(WATCHDOG_MS).toBe(2500);
    expect(MAX_STEPS).toBe(5000);
    expect(COOPERATIVE_TIMEOUT_MS).toBeLessThan(WATCHDOG_MS);
  });

  it('posts a run request carrying the step and time limits', () => {
    const { guarded, workers } = setup();
    void guarded.run('javascript', 'let a = 1;');
    const req = workers[0]!.lastRun();
    expect(req).toMatchObject({ type: 'run', language: 'javascript', source: 'let a = 1;', maxSteps: 5000, timeoutMs: COOPERATIVE_TIMEOUT_MS });
  });

  it('does nothing before 2500 ms, then terminates, respawns and returns a synthetic TraceLimitExceeded', async () => {
    const { guarded, workers } = setup();
    const pending = guarded.run('javascript', 'while (true) {}');
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS - 1);
    expect(workers[0]!.terminated).toBe(false);
    expect(guarded.restartCount).toBe(0);

    await vi.advanceTimersByTimeAsync(1);
    const outcome = await pending;
    expect(workers[0]!.terminated).toBe(true);
    expect(workers).toHaveLength(2); // a clean replacement was spawned
    expect(guarded.restartCount).toBe(1);

    expect(outcome.watchdogTriggered).toBe(true);
    expect(outcome.workerMs).toBeNull();
    expect(outcome.analysis.haltedByLimit).toBe(true);
    expect(outcome.analysis.diagnosticSummary).toContain('TraceLimitExceeded');
    const limit = outcome.analysis.rootNodes.flatMap((n) => [n, ...n.children]).find((n) => n.limitExceeded);
    expect(limit).toBeDefined();
  });

  it('the respawned Worker serves the next run normally', async () => {
    const { guarded, workers } = setup();
    const first = guarded.run('javascript', 'native();');
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS);
    await first;

    const second = guarded.run('javascript', 'ok();');
    const fresh = workers[1]!;
    const req = fresh.lastRun();
    fresh.reply({
      type: 'result',
      id: req.id,
      events: [
        { seq: 1, kind: 'enter', name: '<main>', line: 1, depth: 1, timestampMs: 0 },
        { seq: 2, kind: 'exit', name: '<main>', line: 1, depth: 1, timestampMs: 1 },
      ],
      error: null,
      totalMs: 1.5,
    });
    const outcome = await second;
    expect(outcome.watchdogTriggered).toBe(false);
    expect(outcome.workerMs).toBe(1.5);
    expect(outcome.analysis.haltedByLimit).toBe(false);
    expect(guarded.restartCount).toBe(1);
  });

  it('a prompt reply cancels the watchdog (no terminate, no respawn)', async () => {
    const { guarded, workers } = setup();
    const pending = guarded.run('javascript', 'x');
    const w = workers[0]!;
    w.reply({ type: 'result', id: w.lastRun().id, events: [], error: null, totalMs: 0.4 });
    await pending;
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS * 2);
    expect(w.terminated).toBe(false);
    expect(workers).toHaveLength(1);
    expect(guarded.restartCount).toBe(0);
  });

  it('ignores a stale reply from a Worker that was already replaced', async () => {
    const { guarded, workers } = setup();
    const first = guarded.run('javascript', 'native();');
    const staleId = workers[0]!.lastRun().id;
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS);
    await first;

    const second = guarded.run('javascript', 'ok();');
    // The killed Worker's late answer must not settle the new run.
    workers[0]!.reply({ type: 'result', id: staleId, events: [], error: 'stale', totalMs: 9 });
    const fresh = workers[1]!;
    fresh.reply({ type: 'result', id: fresh.lastRun().id, events: [], error: null, totalMs: 2 });
    const outcome = await second;
    expect(outcome.error).toBeNull();
    expect(outcome.workerMs).toBe(2);
  });

  it('rejects a second run while one is in flight', async () => {
    const { guarded } = setup();
    void guarded.run('javascript', 'a');
    await expect(guarded.run('javascript', 'b')).rejects.toBeInstanceOf(RunFailure);
  });

  it('an error reply rejects with a typed RunFailure and keeps the Worker', async () => {
    const { guarded, workers } = setup();
    const pending = guarded.run('javascript', '(');
    const w = workers[0]!;
    w.reply({ type: 'error', id: w.lastRun().id, kind: 'syntax', message: 'Unexpected token', line: 1, column: 1 });
    await expect(pending).rejects.toMatchObject({ name: 'RunFailure', kind: 'syntax', line: 1 });
    expect(workers).toHaveLength(1);
  });

  it('a crashed Worker rejects the run and is replaced', async () => {
    const { guarded, workers } = setup();
    const pending = guarded.run('javascript', 'x');
    workers[0]!.onerror?.({ message: 'boom', preventDefault: () => undefined } as unknown as ErrorEvent);
    await expect(pending).rejects.toMatchObject({ kind: 'worker' });
    expect(workers[0]!.terminated).toBe(true);
    expect(workers).toHaveLength(2);
  });
});

describe('GuardedWorker Python engine status', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('forwards warm-up progress and replays the latest status to late listeners', () => {
    const { guarded, workers } = setup('python');
    const seen: PyodideStatus[] = [];
    guarded.onStatus((s) => seen.push(s));
    const w = workers[0]!;
    w.reply({ type: 'status', state: 'warming', progressPct: 20 });
    w.reply({ type: 'status', state: 'warming', progressPct: 70 });
    w.reply({ type: 'status', state: 'ready', progressPct: 100 });
    expect(seen.map((s) => [s.state, s.progressPct])).toEqual([
      ['warming', 20],
      ['warming', 70],
      ['ready', 100],
    ]);

    const late: PyodideStatus[] = [];
    guarded.onStatus((s) => late.push(s));
    expect(late).toEqual([{ state: 'ready', progressPct: 100 }]);
  });

  it('reports offline without throwing', () => {
    const { guarded, workers } = setup('python');
    const seen: PyodideStatus[] = [];
    guarded.onStatus((s) => seen.push(s));
    workers[0]!.reply({ type: 'status', state: 'offline', detail: 'CDN unreachable' });
    expect(seen).toEqual([{ state: 'offline', detail: 'CDN unreachable' }]);
  });

  it('after a watchdog kill it re-warms the replacement and shows Warming 0%', async () => {
    const { guarded, workers } = setup('python');
    const seen: PyodideStatus[] = [];
    guarded.onStatus((s) => seen.push(s));
    const pending = guarded.run('python', 'sum(range(10**10))');
    await vi.advanceTimersByTimeAsync(WATCHDOG_MS);
    const outcome = await pending;
    expect(outcome.watchdogTriggered).toBe(true);
    expect(workers).toHaveLength(2);
    expect(workers[1]!.posted).toContainEqual({ type: 'warm' });
    expect(seen[seen.length - 1]).toMatchObject({ state: 'warming', progressPct: 0 });
  });
});
