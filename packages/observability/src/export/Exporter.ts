import { Beat } from './Beat.js';

/** What is waiting to be sent, and the beat it leaves on. */
export class Exporter<Item> {
  private static readonly running = new Set<{ flush(): Promise<void> }>();

  private items: Item[] = [];

  private readonly beat: Beat;

  constructor(private readonly send: (items: readonly Item[]) => Promise<unknown>) {
    this.beat = new Beat(() => this.flush());
    Exporter.running.add(this);
  }

  /** Sends what every exporter of this process holds, for a host that stops at its answer. */
  static async flushAll(): Promise<void> {
    await Promise.all([...Exporter.running].map((exporter) => exporter.flush()));
  }

  add(item: Item): void {
    this.items.push(item);
    this.beat.start();
  }

  /** Sends what is waiting now. */
  async flush(): Promise<void> {
    const items = this.items;
    this.items = [];
    await this.send(items);
  }

  /** Stops the beat and sends what is left. */
  stop(): Promise<void> {
    Exporter.running.delete(this);

    return this.beat.stop();
  }
}
