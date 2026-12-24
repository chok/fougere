import { Beat } from './Beat.js';

/** What is waiting to be sent, and the beat it leaves on. */
export class Exporter<Item> {
  private items: Item[] = [];

  private readonly beat: Beat;

  constructor(private readonly send: (items: readonly Item[]) => Promise<unknown>, flushMs?: number) {
    this.beat = new Beat(() => this.flush(), flushMs);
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
    return this.beat.stop();
  }
}
