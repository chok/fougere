import { ConflictError } from '@fougere/core';

export class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';

  constructor(show: { title: string }, waiting: number) {
    super(`${show.title} is sold out`, { details: { waiting } });
  }
}
