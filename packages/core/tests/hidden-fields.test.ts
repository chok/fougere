/** What an entity keeps from its callers, they can neither ask about nor write from inside another. */
import { describe, expect, it } from 'vitest';
import {
  entity,
  json,
  list,
  oneOf,
  optional,
  primary,
  readOnly,
  text,
  writeOnly,
} from '@fougere/schema';
import {
  createApp,
  createLocalRunner,
  Crud,
  crud,
  frond,
  Invocation,
  ListOptions,
} from '../src/index.js';
import { memory } from './memory.js';

class User extends entity({ id: primary(), name: text(), token: writeOnly(text()) }) {}
class Line extends entity({ sku: text(), price: readOnly(optional(text())) }) {}
class Order extends entity({
  id: primary(),
  status: oneOf('open', 'paid'),
  line: json(Line),
  more: list(json(Line)),
}) {}

class UserHandler extends Crud<User> {
  async search(options?: object) {
    return { users: await this.repository.list(options), asked: 1 };
  }
}
class OrderHandler extends Crud<Order> {
  async fix(id: string) {
    return this.repository.update(id, { line: { sku: 'a', price: '12' } as Line });
  }
}

const boot = () =>
  createApp({
    storageFactory: memory,
    fronds: [
      frond('shop', {
        entities: [User, Order],
        handlers: [
          crud(UserHandler, User, {
            operations: {
              search: {
                params: { options: { type: ListOptions, optional: true } },
                output: entity({ users: list(json(User)) }),
              },
            },
          }),
          crud(OrderHandler, Order, {
            operations: { fix: { params: { id: 'string' }, output: Order } },
          }),
        ],
      }),
    ],
  });

describe('a field no caller sees', () => {
  it.each([
    ['a filter', { token: 'sk-ada' }],
    ['a comparison', { where: { token: { contains: 'sk-a' } } }],
    ['an order', { orderBy: 'token' }],
  ])('answers no question: %s', async (_what, query) => {
    await using app = await boot();
    await app.storageFor<User>('user')!.create({ name: 'Ada', token: 'sk-ada' });
    const ask = (op: string) =>
      createLocalRunner(app)({ address: 'user', op }, Invocation.from({ query }));

    await expect(ask('list')).rejects.toThrow(/unknown.*token|token: unknown/i);
    await expect(ask('search')).rejects.toThrow(/unknown.*token|token: unknown/i);
  });

  it('leaves the others to ask about, of the entity an answer holds too', async () => {
    await using app = await boot();
    for (const name of ['Ada', 'Bob'])
      await app.storageFor<User>('user')!.create({ name, token: 'x' });
    const ask = (op: string) =>
      createLocalRunner(app)(
        { address: 'user', op },
        Invocation.from({ query: { name: 'Bob', orderBy: 'name' } }),
      );

    expect(await ask('list')).toMatchObject({ items: [{ name: 'Bob' }] });
    expect(await ask('search')).toEqual({
      users: [{ id: expect.any(String), name: 'Bob' }],
    });
  });
});

describe('a field the server fills, inside another entity', () => {
  const line = { sku: 'a' };

  it.each([
    [
      'in one',
      { status: 'open', line: { ...line, price: '0' }, more: [] },
      'line.price: Read-only',
    ],
    [
      'in a list',
      { status: 'open', line, more: [line, { ...line, price: '0' }] },
      'more.1.price: Read-only',
    ],
  ])('is refused from a caller, %s', async (_where, input, message) => {
    await using app = await boot();

    await expect(
      createLocalRunner(app)(
        { address: 'order', op: 'create' },
        Invocation.from({ input }),
      ),
    ).rejects.toThrow(message);
  });

  it("is the handler's to write, and goes out", async () => {
    await using app = await boot();
    const run = createLocalRunner(app);
    const { id } = (await run(
      { address: 'order', op: 'create' },
      Invocation.from({ input: { status: 'open', line, more: [] } }),
    )) as { id: string };

    expect(
      await run({ address: 'order', op: 'fix' }, Invocation.from({ params: { id } })),
    ).toMatchObject({ line: { sku: 'a', price: '12' } });
  });
});

describe('an operation written by hand that states no output', () => {
  class Tag extends entity({ id: primary(), label: text() }) {}
  class LeakHandler {
    who() {
      return { user: { name: 'Ada', token: 'sk-ada' } };
    }
    row() {
      return { name: 'Ada', token: 'sk-ada' };
    }
    many() {
      return [{ name: 'Ada', token: 'sk-ada' }];
    }
    count() {
      return 3;
    }
    nothing() {
      return undefined;
    }
  }
  const unstated = { params: {} };
  const ask = async (op: string, entities: (typeof User | typeof Tag)[]) => {
    await using app = await createApp({
      storageFactory: memory,
      fronds: [
        frond('shop', {
          entities,
          handlers: [
            {
              ctor: LeakHandler,
              operations: {
                who: unstated,
                row: unstated,
                many: unstated,
                count: unstated,
                nothing: unstated,
              },
            },
          ],
        }),
      ],
    });

    return await createLocalRunner(app)({ address: 'leak', op }, Invocation.empty);
  };

  it.each(['who', 'row', 'many'])(
    'is refused an object while an entity keeps a field from its callers: %s',
    async (op) => {
      await expect(ask(op, [User])).rejects.toThrow(
        /LeakHandler\.\w+ answered an object, and states no output.*User/s,
      );
    },
  );

  it('answers a plain value, or nothing', async () => {
    expect(await ask('count', [User])).toBe(3);
    expect(await ask('nothing', [User])).toBeNull();
  });

  it('is judged by the output `frond.config.ts` states instead', async () => {
    await using app = await createApp({
      storageFactory: memory,
      fronds: [
        frond('shop', {
          entities: [User],
          handlers: [{ ctor: LeakHandler, operations: { who: unstated } }],
          operationsOverrides: { 'leak.who': { output: entity({ user: json(User) }) } },
        }),
      ],
    });

    expect(
      await createLocalRunner(app)({ address: 'leak', op: 'who' }, Invocation.empty),
    ).toEqual({ user: { name: 'Ada' } });
  });

  it('answers what it likes where no entity has anything to keep', async () => {
    expect(await ask('row', [Tag])).toEqual({ name: 'Ada', token: 'sk-ada' });
  });

  it('answers the rows of its own entity, masked, and nothing beside them', async () => {
    class UserHandler {
      first() {
        return { id: '1', name: 'Ada', token: 'sk-ada' };
      }
      withFriend() {
        return { id: '1', name: 'Ada', friend: { name: 'Bob', token: 'sk-bob' } };
      }
    }
    await using app = await createApp({
      storageFactory: memory,
      fronds: [
        frond('shop', {
          entities: [User],
          handlers: [
            { ctor: UserHandler, operations: { first: unstated, withFriend: unstated } },
          ],
        }),
      ],
    });
    const run = createLocalRunner(app);

    expect(await run({ address: 'user', op: 'first' }, Invocation.empty)).toEqual({
      id: '1',
      name: 'Ada',
    });
    await expect(
      run({ address: 'user', op: 'withFriend' }, Invocation.empty),
    ).rejects.toThrow(/UserHandler\.withFriend answered an object in `friend`/);
  });
});
