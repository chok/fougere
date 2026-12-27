import { ConflictError } from '@fougere/core';

export class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}
