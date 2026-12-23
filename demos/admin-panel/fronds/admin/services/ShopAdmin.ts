import { Admin } from '@fougere/admin';

/** Everybody enters, since nobody signs in here: a real one reads `state.user` and refuses. */
export default class ShopAdmin extends Admin {
  override title = 'Fern & Co';

  override resources = {
    order: { operations: { refund: { confirm: 'The customer is paid back today.' } } },
  };

  check(): void {}
}
