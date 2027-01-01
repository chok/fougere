/** Locks on names, in this process: several may share one, or one may hold it alone. */
export class SharedLocks {
  private readonly sharing = new Map<string, number>();

  private readonly alones = new Set<string>();

  private waiting: (() => void)[] = [];

  async shared<R>(names: readonly string[], work: () => Promise<R>): Promise<R> {
    while (names.some((name) => this.alones.has(name))) await this.turn();
    for (const name of names) this.sharing.set(name, this.sharers(name) + 1);

    try {
      return await work();
    } finally {
      for (const name of names) this.leave(name);
      this.wake();
    }
  }

  async alone<R>(names: readonly string[], work: () => Promise<R>): Promise<R> {
    while (names.some((name) => this.alones.has(name) || this.sharers(name) > 0))
      await this.turn();
    for (const name of names) this.alones.add(name);

    try {
      return await work();
    } finally {
      for (const name of names) this.alones.delete(name);
      this.wake();
    }
  }

  private sharers(name: string): number {
    return this.sharing.get(name) ?? 0;
  }

  private leave(name: string): void {
    const left = this.sharers(name) - 1;
    if (left > 0) this.sharing.set(name, left);
    else this.sharing.delete(name);
  }

  private turn(): Promise<void> {
    return new Promise((resolve) => {
      this.waiting.push(resolve);
    });
  }

  private wake(): void {
    const waiting = this.waiting;
    this.waiting = [];
    for (const resolve of waiting) resolve();
  }
}
