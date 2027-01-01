import { ConflictError } from '@fougere/error';

/** What a source throws of a foreign key that does not hold; the guard in front of it then says which row, and which field. */
export class BrokenReferenceError extends ConflictError {
  constructor(rows: string, options?: ConstructorParameters<typeof ConflictError>[1]) {
    super(
      `A row of ${rows} names one that does not exist, or is still named by another.`,
      options,
    );
  }
}
