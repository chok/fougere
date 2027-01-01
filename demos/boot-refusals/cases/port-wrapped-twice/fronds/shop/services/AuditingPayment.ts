import Payment from './Payment.js';

/** Extends the port AND asks for it — the form of a wrapper. */
export default class AuditingPayment extends Payment {
  constructor(private inner: Payment) {
    super();
  }

  override async charge(cents: number) {
    return this.inner.charge(cents);
  }
}
