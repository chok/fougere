import type { Facade } from '@fougere/core';
import type SeatHandler from '../../boxoffice/handlers/SeatHandler.js';
import { SoldOutError } from '../../boxoffice/SoldOutError.js';

export default class CartHandler {
  constructor(private seats: Facade<SeatHandler>) {}

  async buy(show: string): Promise<string> {
    try {
      return await this.seats.book(show);
    } catch (error) {
      if (error instanceof SoldOutError)
        return `waiting list: ${JSON.stringify(error.details)}, ${error.code}, ${error.message}`;
      throw error;
    }
  }
}
