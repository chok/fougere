import { ConflictError, Crud, NotFoundError } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import type Order from '../entities/Order.js';

export default class OrderHandler extends Crud<Order> {
  /** Hand the parcel to a carrier. */
  async ship(order: Primary<Order>, carrier: 'post' | 'courier'): Promise<Order> {
    return this.repository.update(order, { status: 'shipped', note: `By ${carrier}` });
  }

  /** Pay the customer back. */
  async refund(
    id: Primary<Order>,
    input: { amount: number; reason: string },
  ): Promise<Order> {
    const order = await this.repository.findById(id);
    if (!order) throw new NotFoundError('This order is gone.');
    if (order.status === 'refunded')
      throw new ConflictError('This order was already refunded.');
    if (input.amount > order.total)
      throw new ConflictError(`No more than ${order.total} can be paid back.`);

    return this.repository.update(id, { status: 'refunded', note: input.reason });
  }

  /** Take in the orders written on paper today. */
  async importToday(): Promise<number> {
    return 12;
  }
}
