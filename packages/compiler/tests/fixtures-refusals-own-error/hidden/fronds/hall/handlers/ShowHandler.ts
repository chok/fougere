import { ConflictError } from '@fougere/core';

class SoldOutError extends ConflictError {
  static override readonly code = 'SOLD_OUT';
}

export default class ShowHandler {
  async book(): Promise<string> {
    throw new SoldOutError('no seat left');
  }
}
