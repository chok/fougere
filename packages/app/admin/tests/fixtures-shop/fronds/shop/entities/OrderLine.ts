import { entity, number, primary, ref } from '@fougere/schema';
import Order from './Order.js';

/** Nothing of it names it: it is known by its order. */
export default class OrderLine extends entity({
  id: primary(),
  orderId: ref(() => Order, { onDelete: 'cascade' }),
  quantity: number({ integer: true, min: 1 }),
}) {}
