import { ConflictError } from '@fougere/core';
import { SoldOutError } from '../SoldOutError.js';

export default class ShowHandler {
  async book(seats: number): Promise<string> {
    if (seats > 8) throw new ConflictError('too many at once');
    throw new SoldOutError('no seat left');
  }
}
