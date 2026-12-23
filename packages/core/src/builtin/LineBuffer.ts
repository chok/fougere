import type { LogRecord } from './LogRecord.js';

/** Where one boot's lines wait until a destination exists; bounded, dropping the oldest. */
export class LineBuffer {
  private lines: LogRecord[] = [];
  private take?: (line: LogRecord) => void;
  private isDropped = false;

  static readonly MAX = 500;

  /** Whether a line still has somewhere to go. */
  isOpen(): boolean {
    return !this.isDropped;
  }

  /** Whether someone takes them. */
  isTaken(): boolean {
    return this.take !== undefined;
  }

  /** Take it now, or keep it for whoever arrives. */
  push(record: LogRecord): void {
    if (this.isDropped) return;
    if (this.take) {
      try {
        this.take(record);
      } catch { /* announcing never breaks logging, for the same reason a sink does not */ }

      return;
    }
    this.lines.push(record);
    if (this.lines.length > LineBuffer.MAX) this.lines.shift();
  }

  /** Hand what is held over, and everything after it. */
  to(take: (line: LogRecord) => void): () => void {
    this.take = take;
    for (const line of this.lines.splice(0)) take(line);

    return () => { this.take = undefined; };
  }

  /** Forgets what is held and holds nothing more: nobody is coming. */
  drop(): void {
    this.isDropped = true;
    this.lines.length = 0;
  }
}
