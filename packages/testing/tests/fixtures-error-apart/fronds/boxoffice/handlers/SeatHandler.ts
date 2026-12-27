import { ConflictError } from '@fougere/core';
import { SoldOutError } from '../SoldOutError.js';

export default class SeatHandler {
  async book(show: string): Promise<string> {
    if (show === 'Hamlet') throw new SoldOutError({ title: show }, 12);

    throw new ConflictError('The box office is closed');
  }
}
