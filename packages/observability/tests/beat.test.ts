/**
 * The beat: one timer, set again where the runtime refused it, and none at all with `flushMs: 0`.
 *
 * An app built at module scope builds its exporter there, and Cloudflare refuses a deployment whose
 * module scope sets a timer (error 10021).
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { Beat } from '../src/Beat.js';

afterEach(() => { vi.useRealTimers(); });

describe('Beat', () => {
  it('tries again where a timer was refused, and sets one only', () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    const refused = vi.spyOn(globalThis, 'setInterval').mockImplementationOnce(() => {
      throw new Error('Disallowed operation called within global scope.');
    });
    const beat = Beat.every(undefined, run);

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
    Beat.every(0, run);

    vi.advanceTimersByTime(10_000);
    expect(run).not.toHaveBeenCalled();
  });

  it('runs on its own beat, and defaults to every second', () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    Beat.every(undefined, run);

    vi.advanceTimersByTime(3_000);
    expect(run).toHaveBeenCalledTimes(3);
  });

  it('stops the timer first, then sends what is left', async () => {
    vi.useFakeTimers();
    const run = vi.fn(async () => {});
    const beat = Beat.every(1_000, run);

    await beat.stop();
    expect(run).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(10_000);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
