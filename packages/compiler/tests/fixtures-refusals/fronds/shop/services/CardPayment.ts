import { UnprocessableEntityError } from '@fougere/core';
import Payment from './Payment.js';

export default class CardPayment extends Payment {
  async charge(cents: number): Promise<string> {
    if (cents <= 0) throw new UnprocessableEntityError('nothing to charge');

    return 'charged';
  }
}
