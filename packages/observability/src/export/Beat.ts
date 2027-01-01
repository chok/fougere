/** How often a batch leaves, one at a time, and how the beat stops. */
export class Beat {
  private timer: ReturnType<typeof setInterval> | undefined;

  private sending: Promise<void> | undefined;

  constructor(
    private readonly send: () => Promise<void>,
    private readonly ms = 1_000,
  ) {
    this.start();
  }

  /** Starts the timer where it could not yet, unref'd so it never keeps a process alive; `0` sets none. */
  start(): void {
    if (this.timer !== undefined || this.ms <= 0) return;
    try {
      this.timer = setInterval(() => {
        this.sending ??= this.send().finally(() => {
          this.sending = undefined;
        });
      }, this.ms);
      this.timer.unref?.();
    } catch {
      /* a Worker refuses a timer while its module loads: what waits next, inside a request, starts it */
    }
  }

  /** Stops the timer, then sends what is left — the order a process about to exit needs. */
  async stop(): Promise<void> {
    if (this.timer !== undefined) clearInterval(this.timer);
    await Promise.all([this.sending, this.send()]);
  }
}
