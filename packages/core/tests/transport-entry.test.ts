import { describe, expect, it, vi } from 'vitest';
import { Call } from '../src/wire/Call.js';
import type { DispatchPort } from '../src/dispatch/DispatchPort.js';
import { createTransportEntry } from '../src/entry/transport.js';

describe('createTransportEntry', () => {
  it('normalizes legacy transport input before dispatch', async () => {
    const dispatch = vi.fn(async (call: Call) => call.address.toString());
    const entry = createTransportEntry({ dispatch } satisfies DispatchPort, 'admin');

    await expect(
      entry(
        { frond: 'catalog', address: 'product', op: 'create' },
        { params: {}, query: {}, input: { name: 'Fern', omitted: undefined }, state: {} },
      ),
    ).resolves.toBe('admin/product.create');

    const call = dispatch.mock.calls[0]![0];
    expect(call).toBeInstanceOf(Call);
    expect(call.invocation.input).toEqual({ name: 'Fern' });
  });
});
