/** What a reader is given: what moved since it last asked, and what was dropped meanwhile. */
export interface RingPage<Entry> {
  entries: Entry[];
  cursor: number;
  dropped: number;
  /** Changes when the app starts again, and every cursor with it. */
  run: string;
}

/** A bounded list one follows by a cursor; it counts what it drops, so a busy moment never reads as a quiet one. */
export class Ring<Entry extends { seq: number }> {
  private static runs = 0;

  readonly run = `${Date.now().toString(36)}-${(Ring.runs++).toString(36)}`;

  private readonly entries: Entry[] = [];

  private readonly listeners = new Set<(entry: Entry) => void>();

  private lastSeq = 0;

  private dropped = 0;

  constructor(private readonly max = 2_000) {}

  /** A cursor of another run is one of an app that is gone: its reader has seen nothing of this one. */
  since(cursor: number, run = this.run): RingPage<Entry> {
    const from = run === this.run ? cursor : 0;

    return {
      entries: this.entries.filter(({ seq }) => seq > from),
      cursor: this.lastSeq,
      dropped: this.dropped,
      run: this.run,
    };
  }

  /** Tells each entry as it is added or moves, and answers how to stop. */
  watch(listener: (entry: Entry) => void): () => void {
    this.listeners.add(listener);

    return () => this.listeners.delete(listener);
  }

  protected add(entry: Omit<Entry, 'seq'>): Entry {
    const added = { ...entry, seq: ++this.lastSeq } as Entry;
    this.entries.push(added);
    while (this.entries.length > this.max) {
      this.dropped++;
      this.forget(this.entries.shift()!);
    }
    this.tell(added);

    return added;
  }

  /** An entry that changed is above every cursor again. */
  protected move(entry: Entry): void {
    entry.seq = ++this.lastSeq;
    this.tell(entry);
  }

  protected forget(_entry: Entry): void {}

  private tell(entry: Entry): void {
    for (const listener of this.listeners) {
      try {
        listener(entry);
      } catch {
        /* watching never refuses a call */
      }
    }
  }
}
