import Payment from './Payment.js';

export default class OgonePayment extends Payment {
  override async charge(cents: number) {
    return `ogone:${cents}`;
  }
}
