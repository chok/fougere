import { describe, expect, it, vi } from 'vitest';
import { Call } from '../src/wire/Call.js';
import { RouteAddress } from '../src/wire/RouteAddress.js';
import { DispatchTransition } from '../src/dispatch/DispatchTransition.js';
import { DispatchLifecycle } from '../src/dispatch/DispatchLifecycle.js';
import { Dispatcher } from '../src/dispatch/Dispatcher.js';
import type { Route } from '../src/dispatch/Route.js';
import { RouteRegistry } from '../src/dispatch/RouteRegistry.js';
import { InFlight } from '../src/dispatch/InFlight.js';

function setup(execute: Route['execute']) {
  const address = new RouteAddress({ address: 'product', operation: 'list' });
  const route: Route = { kind: 'local', address, execute };
  const routes = new RouteRegistry();
  const transitions: DispatchTransition[] = [];
  const inFlight = new InFlight();
  routes.register(route);

  return {
    call: new Call(address),
    dispatcher: new Dispatcher(
      routes,
      inFlight,
      new DispatchLifecycle([
        (transition) => {
          if (transition instanceof DispatchTransition) transitions.push(transition);
        },
      ]),
    ),
    transitions,
    inFlight,
  };
}

describe('Dispatcher', () => {
  it('resolves and executes through one lifecycle', async () => {
    const execute = vi.fn(async () => ['fern']);
    const { call, dispatcher, transitions } = setup(execute);

    await expect(dispatcher.dispatch(call)).resolves.toEqual(['fern']);

    expect(execute).toHaveBeenCalledWith(call);
    expect(transitions.map(({ stage }) => stage)).toEqual([
      'received',
      'resolved',
      'completed',
      'settled',
    ]);
    expect(transitions.every(Object.isFrozen)).toBe(true);
  });

  it('observes resolution failures and always settles', async () => {
    const transitions: DispatchTransition[] = [];
    const dispatcher = new Dispatcher(
      new RouteRegistry(),
      new InFlight(),
      new DispatchLifecycle([
        (transition) => {
          if (transition instanceof DispatchTransition) transitions.push(transition);
        },
      ]),
    );
    const call = new Call(new RouteAddress({ address: 'missing', operation: 'list' }));

    await expect(dispatcher.dispatch(call)).rejects.toMatchObject({
      code: 'NOT_FOUND',
      address: 'missing',
      operation: 'list',
    });
    expect(transitions.map(({ stage }) => stage)).toEqual([
      'received',
      'failed',
      'settled',
    ]);
  });

  it('observes execution failures without rewriting them', async () => {
    const failure = new Error('storage unavailable');
    const { dispatcher, call, transitions } = setup(async () => {
      throw failure;
    });

    await expect(dispatcher.dispatch(call)).rejects.toBe(failure);
    expect(transitions.map(({ stage }) => stage)).toEqual([
      'received',
      'resolved',
      'failed',
      'settled',
    ]);
    expect(transitions.find(({ stage }) => stage === 'failed')).toMatchObject({
      error: failure,
    });
  });

  it('owns admission for the whole route execution', async () => {
    let finish!: (value: string) => void;
    const execution = new Promise<string>((resolve) => {
      finish = resolve;
    });
    const { dispatcher, call, inFlight } = setup(() => execution);

    const result = dispatcher.dispatch(call);
    expect(inFlight.count).toBe(1);

    finish('done');
    await expect(result).resolves.toBe('done');
    expect(inFlight.count).toBe(0);
  });

  it('observes a call refused by closed admission', async () => {
    const transitions: DispatchTransition[] = [];
    const inFlight = new InFlight();
    await inFlight.drain();
    const dispatcher = new Dispatcher(
      new RouteRegistry(),
      inFlight,
      new DispatchLifecycle([
        (transition) => {
          if (transition instanceof DispatchTransition) transitions.push(transition);
        },
      ]),
    );

    await expect(
      dispatcher.dispatch(
        new Call(new RouteAddress({ address: 'product', operation: 'list' })),
      ),
    ).rejects.toMatchObject({ code: 'SERVICE_UNAVAILABLE' });
    expect(transitions.map(({ stage }) => stage)).toEqual([
      'received',
      'failed',
      'settled',
    ]);
    expect(inFlight.count).toBe(0);
  });

  it('does not let an observer alter the dispatch result', async () => {
    const address = new RouteAddress({ address: 'product', operation: 'count' });
    const routes = new RouteRegistry();
    routes.register({ kind: 'system', address, execute: async () => 2 });
    const failure = new Error('metrics failed');
    const diagnose = vi.fn();
    const lifecycle = new DispatchLifecycle(
      [
        () => {
          throw failure;
        },
      ],
      diagnose,
    );

    await expect(
      new Dispatcher(routes, new InFlight(), lifecycle).dispatch(new Call(address)),
    ).resolves.toBe(2);
    expect(diagnose).toHaveBeenCalledTimes(4);
    expect(diagnose).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ stage: 'received' }),
    );
  });
});
