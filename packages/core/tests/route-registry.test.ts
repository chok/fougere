import { describe, expect, it, vi } from 'vitest';
import { Call } from '../src/wire/Call.js';
import { RouteAddress } from '../src/wire/RouteAddress.js';
import type { RouteKind } from '../src/wire/RouteKind.js';
import type { Route } from '../src/dispatch/Route.js';
import { RouteRegistry } from '../src/dispatch/RouteRegistry.js';

function route(address: RouteAddress, kind: RouteKind = 'local'): Route {
  return { kind, address, execute: vi.fn(async (_call: Call) => kind) };
}

describe('RouteRegistry', () => {
  it('finds the exact registered operation', () => {
    const registry = new RouteRegistry();
    const address = new RouteAddress({ address: 'product', operation: 'list' });
    const registered = route(address);

    registry.register(registered);

    expect(registry.find(new RouteAddress(address.toJSON()))).toBe(registered);
    expect(registry.size).toBe(1);
    expect(registry.routes()).toEqual([registered]);
  });

  it('keeps surfaces distinct', () => {
    const registry = new RouteRegistry();
    const publicRoute = route(
      new RouteAddress({
        surface: 'public',
        address: 'product',
        operation: 'list',
      }),
    );
    const adminRoute = route(
      new RouteAddress({
        surface: 'admin',
        address: 'product',
        operation: 'list',
      }),
    );

    registry.register(publicRoute);
    registry.register(adminRoute);

    expect(registry.find(publicRoute.address)).toBe(publicRoute);
    expect(registry.find(adminRoute.address)).toBe(adminRoute);
    expect(registry.operationNames('product', 'public')).toEqual(['list']);
    expect(registry.operationNames('product', 'admin')).toEqual(['list']);
    expect(registry.operationNames('product')).toEqual([]);
  });

  it('shares system routes across surfaces without widening local routes', () => {
    const registry = new RouteRegistry();
    const system = route(
      new RouteAddress({ address: 'rpc', operation: 'discover' }),
      'system',
    );
    const local = route(new RouteAddress({ address: 'product', operation: 'list' }));
    registry.register(system);
    registry.register(local);

    expect(
      registry.find(
        new RouteAddress({
          surface: 'admin',
          address: 'rpc',
          operation: 'discover',
        }),
      ),
    ).toBe(system);
    expect(
      registry.find(
        new RouteAddress({
          surface: 'admin',
          address: 'product',
          operation: 'list',
        }),
      ),
    ).toBeUndefined();
  });

  it('refuses two owners for the same address', () => {
    const registry = new RouteRegistry();
    const address = new RouteAddress({ address: 'product', operation: 'list' });

    registry.register(route(address, 'local'));

    expect(() => registry.register(route(address, 'remote'))).toThrow(
      /product\.list.*local and remote/,
    );
  });

  it('asks a resolver at each call and keeps nothing it answered, since a caller may invent any name', async () => {
    const registry = new RouteRegistry();
    const address = new RouteAddress({ address: 'product', operation: 'list' });
    const resolved = route(address, 'remote');
    registry.addResolver(() => resolved);

    await expect(registry.resolve(address)).resolves.toBe(resolved);
    expect(registry.size).toBe(0);
    expect(registry.operationNames('product')).toEqual([]);
  });
});
