/**
 * The beat: one timer, set again where the runtime refused it, and none at all with `flushMs: 0`.
 *
 * An app built at module scope builds its exporter there, and Cloudflare refuses a deployment whose
 * module scope sets a timer (error 10021).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { Beat } from '../src/export/Beat.js';

afterEach(() => {
  vi.useRealTimers();
});

describe('Beat', () => {
  it('tries again where a timer was refused, and sets one only', () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    const refused = vi.spyOn(globalThis, 'setInterval').mockImplementationOnce(() => {
      throw new Error('Disallowed operation called within global scope.');
    });
    const beat = new Beat(run);

    beat.start();
    beat.start();
    beat.start();
    vi.advanceTimersByTime(1_000);

    expect(refused).toHaveBeenCalledTimes(2);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('sets no timer when the interval is zero', () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    new Beat(run, 0);

    vi.advanceTimersByTime(10_000);
    expect(run).not.toHaveBeenCalled();
  });

  it('runs on its own beat, and defaults to every second', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    new Beat(run);

    await vi.advanceTimersByTimeAsync(3_000);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('stops the timer first, then sends what is left', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    const beat = new Beat(run, 1_000);

    await beat.stop();
    expect(run).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(10_000);
    expect(run).toHaveBeenCalledTimes(1);
  });

  it('sends one batch at a time, a slow one holding the next back', async () => {
    vi.useFakeTimers();
    let arrive = () => {};
    const run = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          arrive = resolve;
        }),
    );
    new Beat(run, 100);

    await vi.advanceTimersByTimeAsync(500);
    expect(run).toHaveBeenCalledTimes(1);

    arrive();
    await vi.advanceTimersByTimeAsync(100);
    expect(run).toHaveBeenCalledTimes(2);
  });
});
