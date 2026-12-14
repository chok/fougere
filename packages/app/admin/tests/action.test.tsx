/** @vitest-environment jsdom */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Card, entity, number, primary, text } from '@fougere/schema';
import type { IdentityCard } from '@fougere/core/contract';
import type { Fetcher } from '@fougere/app/client';
import { FougereAdmin } from '../src/react.js';

class Order extends entity({ id: primary(), customer: text({ min: 1 }), total: number() }) {}
class Discount extends entity({ percent: number({ min: 1, max: 50, integer: true }) }) {}

const order = Card.fromSchema(Order, 'order').descriptor;
const card: IdentityCard = {
  fronds: [{
    name: 'shop',
    entities: [{ name: 'order', schema: order }],
    facades: [{
      name: 'order',
      ops: [
        { name: 'list', kind: 'query', cardinality: 'page', output: order, params: [{ name: 'options', from: 'query', optional: true }] },
        { name: 'findById', kind: 'query', cardinality: 'maybe', output: order, params: [{ name: 'id', from: 'param', schema: { type: 'string' } }] },
        {
          name: 'discount',
          kind: 'command',
          cardinality: 'one',
          input: Card.fromSchema(Discount, 'discount').descriptor,
          params: [{ name: 'id', from: 'param', schema: { type: 'string' } }, { name: 'input', from: 'input' }],
        },
      ],
    }],
    facts: [],
  }],
};

interface Sent { id: number; method: string; params: { params: Record<string, unknown>; input?: Record<string, unknown> } }

function served() {
  const calls: Sent[] = [];
  const row = { id: 'order_1', customer: 'Alice', total: 100 };
  const answers: Record<string, unknown> = {
    'rpc.discover': card,
    'order.list': { items: [row], total: 1 },
    'order.findById': row,
    'order.discount': { ...row, total: 90 },
  };
  const fetcher: Fetcher = async <T,>(_url: string, options: { method: 'POST'; body: unknown }) => {
    const request = options.body as Sent;
    calls.push(request);

    return { jsonrpc: '2.0', id: request.id, result: answers[request.method] } as T;
  };

  return { calls, fetcher };
}

describe('an action on a row of the list', () => {
  afterEach(cleanup);

  it('opens its own dialog, and sends what it asks for as the type its input declares', async () => {
    window.location.hash = '#/order';
    const { calls, fetcher } = served();
    render(<FougereAdmin fetcher={fetcher} />);

    const row = (await screen.findByText('Alice')).closest('tr')!;
    fireEvent.click(within(row).getByRole('button', { name: 'Discount' }));

    const dialog = await screen.findByRole('dialog');
    expect(window.location.hash).toBe('#/order');
    fireEvent.change(within(dialog).getByRole('textbox'), { target: { value: '10' } });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Discount' }));

    await waitFor(() => expect(calls.map((call) => call.method)).toContain('order.discount'));
    expect(calls.find((call) => call.method === 'order.discount')!.params).toMatchObject({ params: { id: 'order_1' }, input: { percent: 10 } });
    expect(window.location.hash).toBe('#/order');
  });
});
