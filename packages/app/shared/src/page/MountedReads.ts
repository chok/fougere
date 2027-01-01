interface MountedRead {
  /** What it asks now: its input may have changed since it was shown. */
  key: () => string;
  refresh?: () => void;
}

/** The reads the components on screen show, by the address each one asks. */
export class MountedReads {
  private readonly byAddress = new Map<string, Set<MountedRead>>();

  /** Adds a read, and answers what takes it out once its component is gone. */
  add(address: string, read: MountedRead): () => void {
    const reads = this.byAddress.get(address) ?? new Set();
    const mounted = { ...read };
    this.byAddress.set(address, reads.add(mounted));

    return () => {
      reads.delete(mounted);
      if (reads.size === 0 && this.byAddress.get(address) === reads)
        this.byAddress.delete(address);
    };
  }

  /** What the reads of this address ask, or every read on screen. */
  keysOf(address?: string): string[] {
    return [...new Set(this.readsOf(address).map(({ key }) => key()))];
  }

  /** Reads again what is shown of this address, after a command changed it; everything on screen, once somebody else is signed in. */
  refresh(address?: string): void {
    for (const { refresh } of this.readsOf(address)) refresh?.();
  }

  private readsOf(address?: string): MountedRead[] {
    return address === undefined
      ? [...this.byAddress.values()].flatMap((reads) => [...reads])
      : [...(this.byAddress.get(address) ?? [])];
  }
}

/** Those of this page: a command finds the reads of components it never met. */
export const mountedReads = new MountedReads();
