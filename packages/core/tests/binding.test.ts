import { describe, it, expect } from 'vitest';
import type { BindingPlan } from '../src/wire/binding.js';
import { computeBindingPlan } from '../src/bindingPlan.js';
import { ArgumentResolver } from '../src/dispatch/ArgumentResolver.js';
import { createContainer } from '@fougere/container';
import { collectorKeyOf } from '../src/prefab/collector.js';
import type { CollectorResolver } from '../src/module/collector/CollectorResolver.js';
import { lowerFirst } from '@fougere/schema';
import type { Param } from '../src/wire/Param.js';
import type { InvocationContext } from '../src/wire/InvocationContext.js';

function param(name: string, typeName: string, optional = false): Param {
  return { name, type: { raw: typeName, name: typeName }, optional };
}

function ctx(overrides: Partial<InvocationContext> = {}): InvocationContext {
  return { params: {}, query: {}, input: undefined, state: {}, ...overrides };
}

/** A scope holding these collectors, the way a frond's scope holds its own. */
function scopeWith(collectors: Record<string, CollectorResolver>) {
  const scope = createContainer();
  for (const [typeName, collector] of Object.entries(collectors)) scope.registerValue(collectorKeyOf(typeName), collector);

  return scope;
}

const resolve = (plan: BindingPlan, invocation: InvocationContext, collectors: Record<string, CollectorResolver> = {}) =>
  new ArgumentResolver(scopeWith(collectors)).resolve(plan, invocation);

describe('computeBindingPlan', () => {
  const noCollectors = new Set<string>();

  it('findById(id: string) → [param "id"]', () => {
    const plan = computeBindingPlan([param('id', 'string')], noCollectors);
    expect(plan).toEqual([
      { name: 'id', source: { kind: 'param', name: 'id', coerce: undefined }, optional: false },
    ]);
  });

  it('create(data: CreatePost) → [input]', () => {
    const plan = computeBindingPlan([param('data', 'CreatePost')], noCollectors);
    expect(plan).toEqual([
      { name: 'data', source: { kind: 'input' }, optional: false },
    ]);
  });

  it('update(id: string, data: UpdatePost) → [param "id", input]', () => {
    const plan = computeBindingPlan(
      [param('id', 'string'), param('data', 'UpdatePost')],
      noCollectors,
    );
    expect(plan).toHaveLength(2);
    expect(plan[0].source).toEqual({ kind: 'param', name: 'id', coerce: undefined });
    expect(plan[1].source).toEqual({ kind: 'input' });
  });

  it('list(options?: ListOptions) → [query] optional', () => {
    const plan = computeBindingPlan([param('options', 'ListOptions', true)], noCollectors);
    expect(plan[0].optional).toBe(true);
    expect(plan[0].source).toEqual({ kind: 'query' });
  });

  it('searchByTitle(query: string, limit: number) → [param, param coerce number]', () => {
    const plan = computeBindingPlan(
      [param('query', 'string'), param('limit', 'number')],
      noCollectors,
    );
    expect(plan[0].source).toEqual({ kind: 'param', name: 'query', coerce: undefined });
    expect(plan[1].source).toEqual({ kind: 'param', name: 'limit', coerce: 'number' });
  });

  it('create(data: CreatePost, author: User) with UserCollector → [input, collector]', () => {
    const collectors = new Set(['user']);
    const plan = computeBindingPlan(
      [param('data', 'CreatePost'), param('author', 'User')],
      collectors,
    );
    expect(plan[0].source).toEqual({ kind: 'input' });
    expect(plan[1].source).toEqual({ kind: 'collector', typeName: 'user' });
  });

  // The set is keyed by `lowerFirst`, the way the scan spells it. Looking a
  // parameter up with `toLowerCase()` agreed on one word and diverged on two, so
  // `AuthorUser` fell through to branch 4 and the parameter took the request input.
  it('draft(author: AuthorUser) with AuthorUserCollector → [collector], not [input]', () => {
    const collectors = new Set([lowerFirst('AuthorUser')]);
    const plan = computeBindingPlan([param('author', 'AuthorUser')], collectors);
    expect(plan[0].source).toEqual({ kind: 'collector', typeName: 'authorUser' });
  });

  // A collector's target is a NAME, so a class with no fields answers like any other.
  // The plan cannot tell them apart, which is the whole point: `Ability` is built from
  // state at every call and never read from a row.
  it('read(ability: Ability) with AbilityCollector → [collector], no entity involved', () => {
    const plan = computeBindingPlan([param('ability', 'Ability')], new Set(['ability']));
    expect(plan[0].source).toEqual({ kind: 'collector', typeName: 'ability' });
  });

  it('handler(ctx: InvocationContext) → [value]', () => {
    const plan = computeBindingPlan([param('ctx', 'InvocationContext')], noCollectors);
    expect(plan[0].source).toEqual({ kind: 'value', type: 'InvocationContext' });
  });

  it('toggle(active: boolean) → [param coerce boolean]', () => {
    const plan = computeBindingPlan([param('active', 'boolean')], noCollectors);
    expect(plan[0].source).toEqual({ kind: 'param', name: 'active', coerce: 'boolean' });
  });
});

describe('ArgumentResolver', () => {
  const optionalValue: BindingPlan = [
    { name: 'value', source: { kind: 'param', name: 'value' }, optional: true },
  ];

  it('resolves an absent optional parameter as undefined', async () => {
    expect(await resolve(optionalValue, ctx())).toEqual([undefined]);
  });

  it('keeps an explicit null instead of treating it as a missing param', async () => {
    expect(await resolve(optionalValue, ctx({
      params: { value: null },
      query: { value: 'query fallback' },
    }))).toEqual([null]);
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
      { name: 'limit', source: { kind: 'param', name: 'limit', coerce: 'number' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ query: { limit: '25' } }));
    expect(args).toEqual([25]);
  });

  it('coerces boolean from string', async () => {
    const plan: BindingPlan = [
      { name: 'active', source: { kind: 'param', name: 'active', coerce: 'boolean' }, optional: false },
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
      { name: 'ctx', source: { kind: 'value', type: 'InvocationContext' }, optional: false },
    ];
    const args = await resolve(plan, invocation);
    expect(args[0]).toBe(invocation);
  });

  it('resolves collector', async () => {
    const fakeUser = { id: 'u1', name: 'Alice' };
    const plan: BindingPlan = [
      { name: 'author', source: { kind: 'collector', typeName: 'user' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ state: { userId: 'u1' } }), { user: { collect: async () => fakeUser } });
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
      { name: 'author', source: { kind: 'collector', typeName: 'user' }, optional: false },
    ];
    const args = await resolve(plan, ctx({ input, state: { userId: 'u1' } }), { user: { collect: async () => user } });
    expect(args).toEqual([input, user]);
  });
});
