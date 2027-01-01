import type { Present } from '@fougere/core';
import type Line from '../entities/Line.js';
import type Order from '../entities/Order.js';

export default class Cheapest implements Partial<Present<Order>> {
  constructor(readonly inner: Present<Order>) {}

  cheapest(orders: Order[]): Line[] {
    return orders.map(
      ({ id }) => ({ id: `${id}-1`, quantity: 2, cost: 'secret' }) as Line,
    );
  }
}
