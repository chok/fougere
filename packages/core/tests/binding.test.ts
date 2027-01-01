import { Key } from '../src/wire/Key.js';
import { describe, it, expect } from 'vitest';
import type { BindingPlan } from '../src/wire/binding.js';
import { WrittenOperation } from '../src/frond/WrittenOperation.js';
import type { DeclaredOperation } from '../src/frond/DeclaredOperation.js';
import { InvocationContext, ListOptions, type DeclaredParams } from '../src/index.js';
import { ArgumentResolver } from '../src/dispatch/ArgumentResolver.js';
import { Container } from '@fougere/container';
import type { CollectorResolver } from '../src/module/collector/CollectorResolver.js';
import { Create, entity, primary, text } from '@fougere/schema';

const bindingOf = (
  params: DeclaredOperation['params'],
  collected?: ReadonlySet<string>,
) => new WrittenOperation('op', { params }, collected).binding();

function ctx(overrides: Partial<InvocationContext> = {}): InvocationContext {
  return { params: {}, query: {}, input: undefined, state: {}, ...overrides };
}

/** A scope holding these collectors, the way a frond's scope holds its own. */
function scopeWith(collectors: Record<string, CollectorResolver>) {
  const scope = new Container();
  for (const [typeName, collector] of Object.entries(collectors))
    scope.registerValue(Key.collect(typeName), collector);

  return scope;
}

const resolve = (
  plan: BindingPlan,
  invocation: InvocationContext,
  collectors: Record<string, CollectorResolver> = {},
) => new ArgumentResolver(scopeWith(collectors)).resolve(plan, invocation);

describe('bindingOf', () => {
  class Post extends entity({ id: primary(), title: text() }) {}
  class AuthorUser extends entity({ id: primary(), name: text() }) {}
  const boundBy = (params: DeclaredParams, collected: string[] = []) =>
    bindingOf(params, new Set(collected)).map(({ source }) => source);

  it('reads a primitive off the URL, by name', () => {
    expect(bindingOf({ id: 'string' })).toEqual([
      {
        name: 'id',
        source: { kind: 'param', name: 'id', shape: { type: 'string' } },
        optional: false,
      },
    ]);
    expect(boundBy({ limit: 'number', on: 'boolean' })).toEqual([
      { kind: 'param', name: 'limit', shape: { type: 'number' } },
      { kind: 'param', name: 'on', shape: { type: 'boolean' } },
    ]);
  });

  it('takes an entity as the body, beside what designates a row', () => {
    expect(boundBy({ id: 'string', data: Post })).toEqual([
      { kind: 'param', name: 'id', shape: { type: 'string' } },
      { kind: 'input' },
    ]);
  });

  it('keeps an optional parameter optional', () => {
    expect(bindingOf({ options: { type: ListOptions, optional: true } })).toEqual([
      { name: 'options', source: { kind: 'query' }, optional: true },
    ]);
  });

  it('takes a collected entity from its collector, and not from the body', () => {
    expect(boundBy({ data: Post, author: AuthorUser }, ['authorUser'])).toEqual([
      { kind: 'input' },
      { kind: 'collector', typeName: 'authorUser' },
    ]);
  });

  it('takes a collected class that is no entity the same way', () => {
    expect(boundBy({ ability: { raw: 'Ability' } }, ['ability'])).toEqual([
      { kind: 'collector', typeName: 'ability' },
    ]);
  });

  it('never takes what a request sends from a collector', () => {
    expect(boundBy({ input: Create(AuthorUser) }, ['authorUser'])).toEqual([
      { kind: 'input' },
    ]);
  });

  it('says it knows nothing of a type no value stands for, unless it is an object written in place', () => {
    expect(
      boundBy({ token: { raw: 'OpaqueToken' }, at: { raw: '{ x: number }' } }),
    ).toEqual([{ kind: 'unknown' }, { kind: 'input' }]);
  });

  it('reads a list of primitives, and knows no request carrying a list of entities', () => {
    expect(boundBy({ ids: ['string'], posts: [Post] })).toEqual([
      { kind: 'param', name: 'ids', shape: { type: 'array', items: { type: 'string' } } },
      { kind: 'unknown' },
    ]);
  });

  it('hands the call itself to whoever asks for it', () => {
    expect(boundBy({ context: InvocationContext })).toEqual([
      { kind: 'value', type: 'InvocationContext' },
    ]);
  });
});

describe('ArgumentResolver', () => {
  const optionalValue: BindingPlan = [
    {
      name: 'value',
      source: { kind: 'param', name: 'value', shape: { type: ['string', 'null'] } },
      optional: true,
    },
  ];

  it('resolves an absent optional parameter as undefined', async () => {
    expect(await resolve(optionalValue, ctx())).toEqual([undefined]);
  });

  it('keeps an explicit null instead of treating it as a missing param', async () => {
    expect(
      await resolve(
        optionalValue,
        ctx({
          params: { value: null },
          query: { value: 'query fallback' },
        }),
      ),
    ).toEqual([null]);
  });

  it('distinguishes absence from explicit null for an optional nullable parameter', async () => {
    const absent = await resolve(optionalValue, ctx());
    const explicit = await resolve(optionalValue, ctx({ query: { value: null } }));

    expect(absent[0]).toBeUndefined();
    expect(explicit[0]).toBeNull();
  });

  it('resolves param from URL params', async () => {
    const plan: BindingPlan = [
      { name: 'id', source: { kind: 'param', name: 'id' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ params: { id: 'abc-123' } }));
    expect(args).toEqual(['abc-123']);
  });

  it('falls back to query when param not in URL params', async () => {
    const plan: BindingPlan = [
      { name: 'search', source: { kind: 'param', name: 'search' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ query: { search: 'hello' } }));
    expect(args).toEqual(['hello']);
  });

  it('coerces number from string', async () => {
    const plan: BindingPlan = [
      {
        name: 'limit',
        source: { kind: 'param', name: 'limit', shape: { type: 'number' } },
        optional: false,
      },
    ];
    const args = await resolve(plan, ctx({ query: { limit: '25' } }));
    expect(args).toEqual([25]);
  });

  it('coerces boolean from string', async () => {
    const plan: BindingPlan = [
      {
        name: 'active',
        source: { kind: 'param', name: 'active', shape: { type: 'boolean' } },
        optional: false,
      },
    ];
    const args = await resolve(plan, ctx({ query: { active: 'true' } }));
    expect(args).toEqual([true]);

    const args2 = await resolve(plan, ctx({ query: { active: '0' } }));
    expect(args2).toEqual([false]);
  });

  it('resolves input', async () => {
    const input = { title: 'Hello', content: 'World' };
    const plan: BindingPlan = [
      { name: 'data', source: { kind: 'input' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ input }));
    expect(args).toEqual([input]);
  });

  it('resolves context', async () => {
    const invocation = ctx({ state: { userId: 'u1' } });
    const plan: BindingPlan = [
      {
        name: 'ctx',
        source: { kind: 'value', type: 'InvocationContext' },
        optional: false,
      },
    ];
    const args = await resolve(plan, invocation);
    expect(args[0]).toBe(invocation);
  });

  it('resolves collector', async () => {
    const fakeUser = { id: 'u1', name: 'Alice' };
    const plan: BindingPlan = [
      {
        name: 'author',
        source: { kind: 'collector', typeName: 'user' },
        optional: false,
      },
    ];
    const args = await resolve(plan, ctx({ state: { userId: 'u1' } }), {
      user: { collect: async () => fakeUser },
    });
    expect(args).toEqual([fakeUser]);
  });

  it('resolves full update(id, data) plan', async () => {
    const plan: BindingPlan = [
      { name: 'id', source: { kind: 'param', name: 'id' }, optional: false },
      { name: 'data', source: { kind: 'input' }, optional: false },
    ];
    const input = { title: 'Updated' };
    const args = await resolve(plan, ctx({ params: { id: 'x-1' }, input }));
    expect(args).toEqual(['x-1', input]);
  });

  it('resolves create(data, author) with collector', async () => {
    const input = { title: 'New Post' };
    const user = { id: 'u1', role: 'admin' };
    const plan: BindingPlan = [
      { name: 'data', source: { kind: 'input' }, optional: false },
      {
        name: 'author',
        source: { kind: 'collector', typeName: 'user' },
        optional: false,
      },
    ];
    const args = await resolve(plan, ctx({ input, state: { userId: 'u1' } }), {
      user: { collect: async () => user },
    });
    expect(args).toEqual([input, user]);
  });
});
