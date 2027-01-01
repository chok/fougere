import { FougereError } from '@fougere/error';
import type { Logger } from '../../builtin/Logger.js';

/** One write that landed, and how to take it back. */
interface Undo {
  /** What it will undo, in the sentence a failure report needs. */
  what: string;
  run(): Promise<void>;
}

/** The writes of a `Transaction` whose source has no transaction, in the order they landed. */
export class UndoJournal {
  readonly entries: Undo[] = [];

  record(what: string, run: () => Promise<unknown>): void {
    this.entries.push({
      what,
      run: async () => {
        await run();
      },
    });
  }

  /** Takes every write back, most recent first, then throws what made it necessary. */
  async undo(cause: unknown, log: Logger): Promise<never> {
    const stuck: string[] = [];
    for (const undo of this.entries.toReversed()) {
      try {
        await undo.run();
      } catch (failure) {
        stuck.push(`${undo.what} — ${FougereError.from(failure).message}`);
        log.error(`The Transaction could not undo ${undo.what}`, failure);
      }
    }
    if (stuck.length === 0) throw cause;

    throw new Error(
      `The Transaction failed, and ${stuck.length} of ${this.entries.length} write(s) could not be undone and stay in the database: ` +
        `${stuck.join('; ')}. The failure was: ${FougereError.from(cause).message}`,
      { cause },
    );
  }
}
