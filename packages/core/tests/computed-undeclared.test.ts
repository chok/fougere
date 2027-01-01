/** A computed field of a `fronds.ts` written by hand that does not say what it answers. */
import { describe, expect, it } from 'vitest';
import { entity, primary, text, writeOnly } from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  Crud,
  crud,
  frond,
  Invocation,
  Present,
  type PresenterFieldMeta,
} from '../src/index.js';

class Order extends entity({ id: primary() }) {}
class Line extends entity({ id: primary(), cost: writeOnly(text()) }) {}
class OrderHandler extends Crud<Order> {
  override async findById(id: string): Promise<Order> {
    return { id } as Order;
  }
}
class OrderPresenter extends Present<Order> {
  lines(orders: Order[]): Line[][] {
    return orders.map(({ id }) => [{ id, cost: 'secret' } as Line]);
  }
  count(orders: Order[]): number[] {
    return orders.map(() => 1);
  }
}

async function found(
  fieldMeta: PresenterFieldMeta[],
  entities: (typeof Order | typeof Line)[] = [Order, Line],
): Promise<unknown> {
  await using app = await createApp({
    fronds: [
      frond('shop', {
        entities,
        handlers: [crud(OrderHandler, Order)],
        presenters: [{ ctor: OrderPresenter, extends: [Present, Order], fieldMeta }],
      }),
    ],
    storageFactory: (() => ({})) as never,
  });

  return createLocalRunner(app)(
    { address: 'order', op: 'findById' },
    Invocation.from({ params: { id: 'o1' } }),
  );
}

describe('a computed field that does not say what it answers', () => {
  it('is refused when it answers an object and an entity of the app hides a field', async () => {
    await expect(found([])).rejects.toThrow(
      'Present<Order>.lines answered an object, and states no output. Line keeps a field from its callers',
    );
  });

  it('goes out once it says so, without what the entity hides', async () => {
    expect(await found([{ name: 'lines', output: [Line] }])).toEqual({
      id: 'o1',
      lines: [{ id: 'o1' }],
      count: 1,
    });
  });

  it('goes out as it is when no entity hides anything', async () => {
    expect(await found([], [Order])).toEqual({
      id: 'o1',
      lines: [{ id: 'o1', cost: 'secret' }],
      count: 1,
    });
  });
});
