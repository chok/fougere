import {
  created,
  date,
  entity,
  list,
  number,
  oneOf,
  optional,
  primary,
  readOnly,
  ref,
  text,
} from '@fougere/schema';
import Customer from './Customer.js';

export default class Order extends entity({
  id: primary(),
  reference: text({ max: 20, description: 'What the customer reads on the invoice.' }),
  customerId: ref(() => Customer),
  total: number({ min: 0 }),
  status: readOnly(
    oneOf('pending', 'paid', 'shipped', 'refunded', { default: 'pending' }),
  ),
  tags: list(text(), { default: [] }),
  note: optional(text({ max: 2000 })),
  deliverAt: optional(date()),
  createdAt: created(),
}) {}
