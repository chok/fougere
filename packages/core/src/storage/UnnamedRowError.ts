import { FougereError } from '@fougere/error';

/** What names one row was asked of an entity with no `primary()`: guessing which one would read, change or delete others. */
export class UnnamedRowError extends FougereError {
  static override readonly errorName: string = 'UnnamedRowError';

  static override readonly code = 'row-unnamed';

  constructor(rows: string) {
    super(`${rows} has no primary(), so no gesture can name one of its rows. Read them with list(), findBy() or findAllBy(), or give the entity a primary().`);
  }
}
