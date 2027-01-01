/**
 * The one cycle every door runs, whichever package brought it: core names no door. A request is
 * not a call — one document may make several — so each call says which request it answers.
 */
import { describe, it, expect } from 'vitest';
import { Format } from '@fougere/schema';
import {
  createApp,
  DispatchTransition,
  DoorTransition,
  FougereError,
  frond,
  Protocols,
  type Door,
  type DoorOutcome,
  ForbiddenError,
  BadRequestError,
} from '../src/index.js';
import { op } from './contract.js';

class OrderHandler {
  async list() {
    return ['a', 'b'];
  }
  async count() {
    return 2;
  }
  async boom(): Promise<never> {
    throw new Error('secret at /etc/db.sqlite');
  }
  async locked(): Promise<never> {
    throw new ForbiddenError('Not yours.');
  }
}

const shop = frond('shop', {
  handlers: [
    {
      ctor: OrderHandler,
      deps: [],
      operations: {
        list: op({ cardinality: 'many' }),
        count: op({ cardinality: 'none' }),
        boom: op({ cardinality: 'none' }),
        locked: op({ cardinality: 'none' }),
      },
    },
  ],
});

/** A door of no real kind: it receives op names, calls each, and answers what came back. */
function lineDoor(
  app: Awaited<ReturnType<typeof createApp>>,
  refuseOn?: string,
): Door<string, string[], DoorOutcome> {
  return {
    name: 'line',
    decode: async (received) => {
      if (received === refuseOn) throw new BadRequestError('Unreadable line.');

      return received.split(' ');
    },
    run: async (ops) => {
      const facade = app.facadeFor('order')!;

      return Promise.all(ops.map((name) => facade[name]!({})));
    },
    encode: (outcome) => outcome,
  };
}

describe('a door', () => {
  it('runs every call a request makes within that request, and says so', async () => {
    await using app = await createApp({ fronds: [shop] });
    const seen: (DispatchTransition | DoorTransition)[] = [];
    app.observe((transition) => seen.push(transition));

    expect(await app.answer(lineDoor(app), 'list count')).toEqual({
      answered: [['a', 'b'], 2],
    });
    await app.answer(lineDoor(app), 'list');

    const requests = seen
      .filter(
        (transition) =>
          transition instanceof DoorTransition && transition.stage === 'received',
      )
      .map((transition) => (transition as DoorTransition).request);
    const calls = seen.filter(
      (transition): transition is DispatchTransition =>
        transition instanceof DispatchTransition && transition.stage === 'received',
    );
    expect(requests).toHaveLength(2);
    expect(calls.map((call) => call.request)).toEqual([
      requests[0],
      requests[0],
      requests[1],
    ]);
    expect(requests[0]!.door).toBe('line');
    expect(requests[0]!.id).not.toBe(requests[1]!.id);
  });

  it('announces its steps around the calls, in order', async () => {
    await using app = await createApp({ fronds: [shop] });
    const steps: string[] = [];
    app.observe((transition) =>
      steps.push(
        transition instanceof DoorTransition
          ? `door:${transition.stage}`
          : `call:${transition.stage}`,
      ),
    );

    await app.answer(lineDoor(app), 'count');

    expect(steps).toEqual([
      'door:received',
      'door:decoded',
      'call:received',
      'call:resolved',
      'call:completed',
      'call:settled',
      'door:encoded',
    ]);
  });

  it('hands the door a refusal in the words its caller may read', async () => {
    await using app = await createApp({ fronds: [shop] });

    const locked = (await app.answer(lineDoor(app), 'locked')) as {
      refused: FougereError;
    };
    const boom = (await app.answer(lineDoor(app), 'boom')) as { refused: FougereError };

    expect([locked.refused.code, locked.refused.message]).toEqual([
      'FORBIDDEN',
      'Not yours.',
    ]);
    expect([boom.refused.code, boom.refused.message]).toEqual([
      'INTERNAL_ERROR',
      'Internal error',
    ]);
  });

  it('hands a trusted door the accident whole — its caller is the operator', async () => {
    await using app = await createApp({ fronds: [shop] });

    const boom = (await app.answer({ ...lineDoor(app), trusted: true }, 'boom')) as {
      refused: FougereError;
    };

    expect([boom.refused.code, boom.refused.message]).toEqual([
      'INTERNAL_ERROR',
      'secret at /etc/db.sqlite',
    ]);
  });

  it('refuses a request it cannot decode before any call, and still answers it', async () => {
    await using app = await createApp({ fronds: [shop] });
    const seen: string[] = [];
    app.observe((transition) =>
      seen.push(
        transition instanceof DoorTransition
          ? `door:${transition.stage}`
          : `call:${transition.stage}`,
      ),
    );

    const answer = (await app.answer(lineDoor(app, 'garbled'), 'garbled')) as {
      refused: FougereError;
    };

    expect(answer.refused.code).toBe('BAD_REQUEST');
    expect(seen).toEqual(['door:received', 'door:failed', 'door:encoded']);
  });

  it('leaves a call no door received without a request', async () => {
    await using app = await createApp({ fronds: [shop] });
    const calls: DispatchTransition[] = [];
    app.observe((transition) => {
      if (transition instanceof DispatchTransition) calls.push(transition);
    });

    await app.facadeFor('order')!.count!({});

    expect(calls.every((call) => call.request === undefined)).toBe(true);
  });
});

/** What a door package declares: the port its wrappers stand in front of. */
Protocols.register('line', {
  format: Format.object('protocol/line').closed(),
  port: 'Line',
});
Protocols.register('other', {
  format: Format.object('protocol/other').closed(),
  port: 'Other',
});

/** The port, as the package hands it out: one gesture, the answer to what arrived. */
declare namespace Line {
  type Received = { line: string };
}
abstract class Line {
  abstract answer(received: Line.Received): Promise<DoorOutcome>;
}

const heard: string[] = [];

class Outer implements Partial<Line> {
  constructor(private inner: Line) {}
  async answer(received: Line.Received): Promise<DoorOutcome> {
    heard.push(`outer:${received.line}`);

    return this.inner.answer(received);
  }
}

class Gate implements Partial<Line> {
  constructor(private inner: Line) {}
  async answer(received: Line.Received): Promise<DoorOutcome> {
    heard.push(`gate:${received.line}`);
    if (received.line === 'forbidden') throw new ForbiddenError('Not at this door.');
    const answer = await this.inner.answer(received);

    return 'answered' in answer ? { answered: { wrapped: answer.answered } } : answer;
  }
}

class Elsewhere implements Partial<Line> {
  constructor(private inner: Line) {}
  async answer(received: Line.Received): Promise<DoorOutcome> {
    heard.push('elsewhere');

    return this.inner.answer(received);
  }
}

/** Bound to one handler: `Line<OrderHandler>`, keyed as written, standing at that handler's address alone. */
class Counted implements Partial<Line> {
  constructor(private inner: Line) {}
  async answer(received: Line.Received): Promise<DoorOutcome> {
    heard.push(`counted:${received.line}`);

    return this.inner.answer(received);
  }
}

/** The same door, handed what arrived as an object — what a wrapper at a door is handed on by. */
function boxedDoor(
  app: Awaited<ReturnType<typeof createApp>>,
): Door<{ line: string }, string[], DoorOutcome> {
  const line = lineDoor(app);

  return {
    name: line.name,
    run: line.run,
    decode: (received) => line.decode(received.line),
    encode: (outcome) => outcome,
  };
}

const wrapperAt = (ctor: abstract new (...args: never[]) => unknown, port: string) => ({
  ctor,
  name: ctor.name,
  deps: [port],
  implements: [port],
});

const guarded = frond('shop', {
  handlers: [
    { ctor: OrderHandler, deps: [], operations: { count: op({ cardinality: 'none' }) } },
  ],
  providers: [
    wrapperAt(Outer, 'Line'),
    wrapperAt(Gate, 'Line'),
    wrapperAt(Elsewhere, 'Other'),
    wrapperAt(Counted, 'Line<OrderHandler>'),
  ],
  ports: { Line: ['Outer', 'Gate'] },
});

describe('a wrapper at a door', () => {
  it("stands around a door answering for its frond's address, outermost first, and may rewrite the answer", async () => {
    heard.length = 0;
    await using app = await createApp({ fronds: [guarded] });

    const answer = await app.answer(
      { ...boxedDoor(app), address: 'order' },
      { line: 'count' },
    );

    expect(answer).toEqual({ answered: { wrapped: [2] } });
    expect(heard).toEqual(['outer:count', 'gate:count', 'counted:count']);
  });

  it('refuses before the door decodes, and the door says the refusal', async () => {
    heard.length = 0;
    await using app = await createApp({ fronds: [guarded] });
    const steps: string[] = [];
    app.observe((transition) => {
      if (transition instanceof DoorTransition) steps.push(transition.stage);
    });

    const answer = (await app.answer(
      { ...boxedDoor(app), address: 'order' },
      { line: 'forbidden' },
    )) as { refused: FougereError };

    expect([answer.refused.code, answer.refused.message]).toEqual([
      'FORBIDDEN',
      'Not at this door.',
    ]);
    expect(steps).toEqual(['received', 'failed', 'encoded']);
  });

  it('stands at no door answering for several addresses, and no call is wrapped by it', async () => {
    heard.length = 0;
    await using app = await createApp({ fronds: [guarded] });

    await app.answer(boxedDoor(app), { line: 'count' });
    await app.facadeFor('order')!.count!({});

    expect(heard).toEqual([]);
  });

  it("refuses a method of a handler's wrapper that names no op of it", async () => {
    class Misspelt {
      constructor(private inner: Line) {}
      async cuont(received: Line.Received) {
        return this.inner.answer(received);
      }
    }
    const typo = frond('shop', {
      handlers: [
        {
          ctor: OrderHandler,
          deps: [],
          operations: { count: op({ cardinality: 'none' }) },
        },
      ],
      providers: [wrapperAt(Misspelt, 'Line<OrderHandler>')],
    });

    await expect(createApp({ fronds: [typo] })).rejects.toThrow(
      /Misspelt\.cuont names no operation of OrderHandler/,
    );
  });

  it('refuses a class of the frond named after a bare key core answers, whatever it does', async () => {
    class Line {
      tally() {
        return 0;
      }
    }
    const unrelated = frond('shop', {
      handlers: [
        {
          ctor: OrderHandler,
          deps: [],
          operations: { count: op({ cardinality: 'none' }) },
        },
      ],
      providers: [Line],
    });

    await expect(createApp({ fronds: [unrelated] })).rejects.toThrow(
      /Line answers the rest of the request in every frond.*Rename the class/s,
    );
  });
});
