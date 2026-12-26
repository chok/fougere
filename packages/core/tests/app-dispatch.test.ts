import { createContainer } from '@fougere/container';
import { describe, expect, it, vi } from 'vitest';
import {
  Call,
  RouteAddress,
  createApp,
  createAppRunner,
  createLocalRunner,
  DispatchTransition,
  type StorageFactory,
} from '../src/index.js';
import fronds from './fixtures/fronds.js';
import { Invocation } from '../src/wire/Invocation.js';

const rows = [{ id: '1', name: 'Fern', price: 12.5 }];
const storageFactory: StorageFactory = () => ({
  list: vi.fn(async () => rows),
  findById: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
}) as never;

describe('App.dispatch', () => {
  it('builds no transition while nobody watches, and sees an observer added while the app runs', async () => {
    await using app = await createApp({ fronds, createContainer, storageFactory });
    const call = () => app.dispatch(new Call(new RouteAddress({ address: 'product', operation: 'list' })));
    await call();

    const transitions: string[] = [];
    const stop = app.observe((transition) => { if (transition instanceof DispatchTransition) transitions.push(transition.stage); });
    await call();
    stop();
    await call();

    expect(transitions).toEqual(['received', 'resolved', 'completed', 'settled']);
  });

  it('executes a local route through the transverse lifecycle', async () => {
    const transitions: DispatchTransition[] = [];
    await using app = await createApp({
      fronds,
      createContainer,
      storageFactory,
    });
    app.observe((transition) => { if (transition instanceof DispatchTransition) transitions.push(transition); });
    const call = new Call(new RouteAddress({ address: 'product', operation: 'list' }));

    await expect(app.dispatch(call)).resolves.toMatchObject([{ id: '1', name: 'Fern' }]);
    expect(transitions.map(({ stage }) => stage))
      .toEqual(['received', 'resolved', 'completed', 'settled']);
    expect(transitions.find(({ stage }) => stage === 'resolved')).toMatchObject({ routeKind: 'local' });
  });

  it('lets a late subscriber watch, and stop watching', async () => {
    const seen: string[] = [];
    await using app = await createApp({
      fronds,
      createContainer,
      storageFactory,
    });

    // `app.use` adds a middleware this late; this is its dual — participate, or watch.
    const stop = app.observe((transition) => seen.push(transition.stage));
    await app.dispatch(new Call(new RouteAddress({ address: 'product', operation: 'list' })));
    expect(seen).toEqual(['received', 'resolved', 'completed', 'settled']);

    stop();
    await app.dispatch(new Call(new RouteAddress({ address: 'product', operation: 'list' })));
    expect(seen).toHaveLength(4);
  });

  it('makes createAppRunner an entry over the same dispatcher', async () => {
    const transitions: DispatchTransition[] = [];
    await using app = await createApp({
      fronds,
      createContainer,
      storageFactory,
    });
    app.observe((transition) => { if (transition instanceof DispatchTransition) transitions.push(transition); });

    await createAppRunner(app)({ address: 'product', op: 'list' }, Invocation.empty);

    expect(transitions.map(({ stage }) => stage))
      .toEqual(['received', 'resolved', 'completed', 'settled']);
  });

  it('shares a system route with every surface', async () => {
    const transitions: DispatchTransition[] = [];
    await using app = await createApp({
      fronds,
      createContainer,
      storageFactory,
    });
    app.observe((transition) => { if (transition instanceof DispatchTransition) transitions.push(transition); });

    await createAppRunner(app, 'admin')(
      { address: 'rpc', op: 'discover' },
      Invocation.empty,
    );

    expect(transitions.find(({ stage }) => stage === 'resolved')).toMatchObject({ routeKind: 'system' });
  });

  it('keeps incoming transports local without a second dispatch engine', async () => {
    const transport = vi.fn(async () => ['remote']);
    await using app = await createApp({
      fronds: [],
      createContainer,
      remotes: { catalog: 'stub://catalog' },
      remoteTransport: () => transport,
    });

    await expect(createLocalRunner(app)(
      { address: 'product', op: 'list' },
      Invocation.empty,
    )).rejects.toMatchObject({ code: 'NOT_FOUND' });
    expect(transport).not.toHaveBeenCalled();
  });
});
