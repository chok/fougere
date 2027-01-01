import { Present } from '@fougere/core';
import type Line from '../entities/Line.js';
import type Order from '../entities/Order.js';

export default class OrderPresenter extends Present<Order> {
  lines(orders: Order[]): Line[][] {
    return orders.map(({ id }) => [{ id: `${id}-1`, quantity: 2, cost: 'secret' } as Line]);
  }

  first(orders: Order[]): (Line | null)[] {
    return orders.map(({ id }) => ({ id: `${id}-1`, quantity: 2, cost: 'secret' }) as Line);
  }

  tags(orders: Order[]): string[][] {
    return orders.map(({ label }) => [label]);
  }
}
