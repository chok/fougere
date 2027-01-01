import { describe, expect, it } from 'vitest';
import type { FacadeName } from '@fougere/app/client';
import { useCommand, useQuery } from '../src/runtime/composables/useFougereData.js';

interface OrderHandler {
  list(): Promise<{ items: { id: string; title: string; paidAt: Date }[] }>;
  findById(id: string): Promise<{ id: string } | undefined>;
  delete(id: string): Promise<boolean>;
}

declare module '@fougere/core/contract' {
  interface FougereOperations {
    'order.list': { errors: 'UNAUTHORIZED'; params: {}; list: true };
    'order.findById': { errors: never; params: { id: 0 } };
    'order.delete': { errors: never; params: { id: 0 }; writes: true };
  }
}

const orders: FacadeName<OrderHandler, 'order'> = { address: 'order' };

/** Never called: what it holds is the compiler's answer, which `typecheck` reads. */
export function pinned(title: string): void {
  void useQuery(orders, 'list', () => ({
    query: {
      limit: 20,
      orderBy: 'paidAt',
      order: 'desc',
      where: title ? { title: { contains: title } } : {},
    },
  }));
  void useCommand(orders, 'delete').execute({ params: { id: 'a' } });

  // @ts-expect-error — an order has no `titel`.
  void useQuery(orders, 'list', () => ({ query: { where: { titel: title } } }));
  // @ts-expect-error — nor when another criterion beside it is right.
  void useQuery(orders, 'list', () => ({ query: { where: { title, titel: title } } }));
  // @ts-expect-error — the parameter is `id`.
  void useQuery(orders, 'findById', { params: { ide: 'a' } });
  // @ts-expect-error — nothing reads a `body`.
  void useQuery(orders, 'findById', () => ({ body: { id: 'a' } }));
  // @ts-expect-error — a page that reads by deleting would delete when it is shown.
  void useQuery(orders, 'delete', { params: { id: 'a' } });
}

describe('what a page may send', () => {
  it('is read by the compiler, not run', () => expect(pinned).toBeTypeOf('function'));
});
