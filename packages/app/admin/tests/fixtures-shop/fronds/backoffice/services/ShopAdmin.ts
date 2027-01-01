import { ForbiddenError, type InvocationContext } from '@fougere/core';
import { Admin } from '@fougere/admin';

export default class ShopAdmin extends Admin {
  override title = 'Fern & Co';

  override resources = {
    ticket: { label: 'Requests', fields: { subject: { label: 'About' } } },
  };

  check({ state }: InvocationContext): void {
    if (state.role === 'visitor') throw new ForbiddenError('The shop staff only.');
  }
}
