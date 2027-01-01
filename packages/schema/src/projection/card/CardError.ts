import { SchemaError } from '../../SchemaError.js';

export class CardError extends SchemaError {
  constructor(problem: string, fix: string) {
    super(
      `The description received from the other process cannot be read: ${problem}.\n  ${fix}`,
    );
  }
}
