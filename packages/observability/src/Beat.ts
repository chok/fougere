/** How often a batch leaves, and how the beat stops. */
export class Beat {
  private timer: ReturnType<typeof setInterval> | undefined;

  private constructor(private readonly ms: number, private readonly run: () => Promise<void>) {}

  /** Runs `run` every `ms`; `0` never does. */
  static every(ms: number | undefined, run: () => Promise<void>): Beat {
    const beat = new Beat(ms ?? 1_000, run);
    beat.start();

    return beat;
  }

  /** Starts the timer where it could not yet, unref'd so it never keeps a process alive. */
  start(): void {
    if (this.timer !== undefined || this.ms <= 0) return;
    try {
      this.timer = setInterval(() => void this.run(), this.ms);
      this.timer.unref?.();
    } catch { /* a Worker refuses a timer while its module loads: what waits next, inside a request, starts it */ }
  }

  /** Stop the timer, then send what is left — the order a process about to exit needs. */
  async stop(): Promise<void> {
    if (this.timer !== undefined) clearInterval(this.timer);
    await this.run();
  }
}
