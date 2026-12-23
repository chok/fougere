import { SchemaError } from '../../SchemaError.js';

/** A card this process cannot read, saying what is wrong and what to do. */
export class CardError extends SchemaError {
  constructor(problem: string, fix: string) {
    super(`The description received from the other process cannot be read: ${problem}.\n  ${fix}`);
  }
}
