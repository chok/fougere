import { describe, it, expect } from 'vitest';
import {
  bool,
  created,
  date,
  email,
  entity,
  Field,
  immutable,
  indexed,
  json,
  list,
  many,
  nullable,
  ON_DELETE,
  number,
  oneOf,
  optional,
  primary,
  readOnly,
  ref,
  Role,
  Shapes,
  text,
  unique,
  updated,
  url,
} from '../src/index.js';

describe('helpers', () => {
  it('primary() creates an auto-generated id field (uuidv7 default)', () => {
    const f = primary();
    expect(Field.is(f)).toBe(true);
    expect(f.shape).toEqual({ type: 'string' });
    expect(f.role?.primary).toBe(true);
    // identity in the graph implies immutability in time (default 2026-07-15)
    expect(f.lifecycle).toEqual({ create: { generate: 'uuidv7' }, update: 'forbidden' });
  });

  it('primary({ generate }) replaces the default', () => {
    const f = primary({ generate: 'uuid' });
    expect(f.role?.primary).toBe(true);
    expect(f.lifecycle?.create).toEqual({ generate: 'uuid' });
  });

  it('primary(field) promotes an existing field to primary key', () => {
    const f = primary(text());
    expect(f.shape?.type).toBe('string');
    expect(f.role?.primary).toBe(true);
    expect(f.lifecycle?.create).toBeUndefined();
    expect(f.lifecycle?.update).toBe('forbidden'); // promotion carries immutability
  });

  it('primary(number()) promotes a number field to primary key', () => {
    const f = primary(number({ integer: true }));
    expect(f.shape).toEqual({ type: 'integer' });
    expect(f.role?.primary).toBe(true);
  });

  it('text() creates a string field with constraints', () => {
    const f = text({ min: 1, max: 255, pattern: '^[a-z]+$' });
    expect(f.shape).toEqual({
      type: 'string',
      minLength: 1,
      maxLength: 255,
      pattern: '^[a-z]+$',
    });
  });

  it('text() creates a string field without options', () => {
    const f = text();
    expect(f.shape?.type).toBe('string');
    expect(Shapes.isNullable(f.shape)).toBe(false);
  });

  it('number() creates a number field with constraints', () => {
    const f = number({ min: 0, max: 100, integer: true, description: 'Percentage' });
    expect(f.shape).toEqual({
      type: 'integer',
      minimum: 0,
      maximum: 100,
      description: 'Percentage',
    });
  });

  it('bool() creates a boolean field', () => {
    const f = bool({ default: false });
    expect(f.shape?.type).toBe('boolean');
    expect(f.lifecycle?.create).toEqual({ value: false });
  });

  it('date() creates a date field', () => {
    const f = date();
    expect(f.shape).toEqual({ type: 'string', format: 'date-time' });
  });

  it('created() creates a date field stamped at creation, immutable after', () => {
    const f = created();
    expect(f.shape).toEqual({ type: 'string', format: 'date-time' });
    expect(f.lifecycle).toEqual({ create: 'now', update: 'forbidden' });
  });

  it('updated() creates a date field stamped at creation and at every update', () => {
    const f = updated();
    expect(f.shape).toEqual({ type: 'string', format: 'date-time' });
    expect(f.lifecycle).toEqual({ create: 'now', update: 'now' });
  });

  it('immutable() forbids re-writing, the other axes and create rule are untouched', () => {
    const f = immutable(text({ min: 1 }));
    expect(f.lifecycle?.update).toBe('forbidden');
    expect(f.shape?.type).toBe('string');
    const id = immutable(primary());
    expect(id.lifecycle).toEqual({ create: { generate: 'uuidv7' }, update: 'forbidden' });
  });

  it('oneOf() creates a string field constrained to an enum', () => {
    const f = oneOf('pending', 'paid', 'shipped');
    expect(f.shape).toEqual({ type: 'string', enum: ['pending', 'paid', 'shipped'] });
  });

  // The types refuse all four; a caller without a compiler does not have them, and these were
  // read as a smaller enum, or as options, with nothing said.
  it('oneOf() takes numbers too, and reads integers as integer', () => {
    expect(oneOf(0, 90, 180, 270).shape).toEqual({
      type: 'integer',
      enum: [0, 90, 180, 270],
    });
    expect(oneOf(0.5, 1).shape).toEqual({ type: 'number', enum: [0.5, 1] });
    expect(oneOf(0, 90, { default: 90 }).lifecycle?.create).toEqual({ value: 90 });
  });

  it('oneOf() refuses what is neither strings, numbers nor their options in last place', () => {
    const stray: readonly (readonly unknown[])[] = [
      ['a', 42],
      ['a', null],
      ['a', ['x']],
      [{ default: 'a' }, 'a'],
      [true, false],
    ];

    for (const args of stray)
      expect(() => (oneOf as (...args: unknown[]) => unknown)(...args)).toThrow(
        /takes strings or numbers/,
      );

    // @ts-expect-error an enum no value satisfies
    expect(() => oneOf()).toThrow(/takes strings or numbers/);

    // @ts-expect-error GraphQL has no union of scalars, so a set is one kind or the other
    expect(() => oneOf('a', 1)).toThrow(/takes strings or numbers/);
  });

  // The two other words that sort their arguments by type before the door, and read a stray
  // one as options with nothing said.
  /**
   * Options are read in ONE place — `Field.create` — so every word refuses the same way.
   * Three of the twelve used to guard for themselves, and the nine others took `text(42)`
   * for a bare `text()`.
   */
  it('every word refuses options that are not an object', () => {
    class Address extends entity({ street: text() }) {}
    const loose =
      <A extends unknown[]>(word: (...args: never[]) => unknown) =>
      (...args: A) =>
        (word as (...args: unknown[]) => unknown)(...args);

    const refused: Record<string, () => unknown> = {
      text: () => loose(text)(42),
      number: () => loose(number)(42),
      bool: () => loose(bool)(42),
      date: () => loose(date)(42),
      json: () => loose(json)(42),
      'json(Address, …)': () => loose(json)(Address, 'x'),
      primary: () => loose(primary)(42),
      list: () => loose(list)(text(), 42),
      ref: () => loose(ref)(Address, 42),
      many: () => loose(many)(Address, 42),
      created: () => loose(created)(42),
      updated: () => loose(updated)(42),
    };

    for (const [word, call] of Object.entries(refused))
      expect(call, word).toThrow(/Options must go in an object/);

    expect(() => loose(primary)(42)).toThrow(
      'Options must go in an object, like { max: 200 } — got 42',
    );

    // What is NOT about the options keeps its own words.
    expect(() => loose(json)(() => 1)).toThrow(/takes an entity/);
    expect(() => loose(oneOf)('a', 42)).toThrow(/takes strings or numbers/);

    expect(() => json()).not.toThrow();
    expect(() => primary()).not.toThrow();
    expect(() => primary(number({ integer: true }))).not.toThrow();
  });

  it('ref() creates a one-relation field', () => {
    class Customer extends entity({ id: primary() }) {}
    const f = ref(Customer);
    expect(f.shape?.type).toBe('string');
    expect(f.role?.relation?.kind).toBe('one');
    expect(f.role?.relation?.to()).toBe(Customer);
    expect(new Role(f).relation?.kind === 'one').toBe(true);
    expect(new Role(f).relation?.to()).toBe(Customer);
  });

  it('ref() states what becomes of this row when the target goes', () => {
    class Customer extends entity({ id: primary() }) {}

    // Unstated is `restrict`, and it is stated NOWHERE: a foreign key already refuses a
    // delete that would orphan a row, so the absence is the same rule written by the engine.
    expect(new Role(ref(Customer)).relation?.onDelete).toBeUndefined();
    for (const action of ON_DELETE) {
      expect(new Role(ref(Customer, { onDelete: action })).relation?.onDelete).toBe(
        action,
      );
    }
  });

  it('many() is an array whose elements live on the other side', () => {
    class OrderLine extends entity({ id: primary() }) {}
    const f = many(OrderLine);
    // The value IS a collection — the field says that much itself. What it does NOT say
    // is the element shape (no `items`): that belongs to the target, and the role names it.
    expect(f.shape).toEqual({ type: 'array' });
    expect(f.role?.relation?.kind).toBe('many');
    expect(f.role?.relation?.to()).toBe(OrderLine);
    expect(new Role(f).relation?.kind === 'many').toBe(true);
    expect(new Role(f).relation?.to()).toBe(OrderLine);
    expect(new Role(text()).relation?.to()).toBeUndefined();
  });

  it('optional() puts null in the grammar and permits absence', () => {
    const f = optional(text());
    expect(f.shape?.type).toEqual(['string', 'null']);
    expect(Shapes.isNullable(f.shape)).toBe(true);
    expect(f.lifecycle?.create).toBe('optional');
  });

  it('json() creates an opaque json field — any value passes', () => {
    const f = json();
    expect(f.shape).toEqual({ type: 'object' });
    class Holder extends entity({ id: primary(), data: json() }) {}
    expect(Holder.validate({ data: { anything: [1, 'x'] } }).success).toBe(true);
  });

  it('list() embeds the element shape — every element is validated by the engine', () => {
    class Post extends entity({
      id: primary(),
      tags: list(text({ min: 1 }), { max: 3 }),
    }) {}
    const f = Post.getFields().tags;
    expect(f.shape).toEqual({
      type: 'array',
      items: { type: 'string', minLength: 1 },
      maxItems: 3,
    });

    expect(Post.validate({ tags: ['a', 'b'] }).success).toBe(true);
    expect(Post.validate({ tags: [] }).success).toBe(true);
    expect(Post.validate({ tags: ['a', ''] }).success).toBe(false); // element violates minLength
    expect(Post.validate({ tags: ['a', 'b', 'c', 'd'] }).success).toBe(false); // maxItems
    expect(Post.validate({ tags: 'a' }).success).toBe(false); // not an array
  });

  it('list() keeps the shape of an item, and refuses every axis stated beside it', () => {
    class Other extends entity({ id: primary() }) {}

    // `nullable()` writes into the shape, so it is the one rule an item can carry.
    expect(list(nullable(text())).shape).toEqual({
      type: 'array',
      items: { type: ['string', 'null'] },
    });

    // A sentence about an item is JSON Schema, so it lands in the shape and travels with it.
    expect(list(text({ description: 'un tag' })).shape).toEqual({
      type: 'array',
      items: { type: 'string', description: 'un tag' },
    });

    const beside = [
      many(Other),
      unique(text()),
      indexed(text()),
      readOnly(text()),
      immutable(text()),
      optional(text()),
    ];

    for (const stated of beside)
      expect(() => list(stated as never)).toThrow(/Put the rule on the list/);
  });

  it('format predicates (email, uuid, uri) are asserted by the engine', () => {
    class Account extends entity({
      id: primary(),
      mail: email(),
      site: optional(url()),
      token: text({ format: 'uuid' }),
    }) {}
    expect(
      Account.validate({ mail: 'a@b.co', token: '123e4567-e89b-12d3-a456-426614174000' })
        .success,
    ).toBe(true);
    expect(
      Account.validate({
        mail: 'not-an-email',
        token: '123e4567-e89b-12d3-a456-426614174000',
      }).success,
    ).toBe(false);
    expect(Account.validate({ mail: 'a@b.co', token: 'nope' }).success).toBe(false);
    expect(
      Account.validate({
        mail: 'a@b.co',
        token: '123e4567-e89b-12d3-a456-426614174000',
        site: ':not a url',
      }).success,
    ).toBe(false);
    expect(
      Account.validate({
        mail: 'a@b.co',
        token: '123e4567-e89b-12d3-a456-426614174000',
        site: 'https://x.dev',
      }).success,
    ).toBe(true);
  });

  it('json(Entity) embeds the entity shape — nested structure is validated', () => {
    class Address extends entity({
      street: text({ min: 1 }),
      zip: text(),
      country: optional(text()),
    }) {}
    class Customer extends entity({ id: primary(), address: json(Address) }) {}

    const f = Customer.getFields().address;
    expect(f.shape?.type).toBe('object');
    expect((f.shape as { required?: string[] }).required).toEqual(['street', 'zip']);
    // shape-only embed: nested role/lifecycle/boundary are stripped
    expect(JSON.stringify(f.shape)).not.toContain('x-fougere');

    expect(
      Customer.validate({ address: { street: '1 rue X', zip: '75001' } }).success,
    ).toBe(true);
    const bad = Customer.validate({ address: { street: '', zip: '75001' } }); // minLength violated, nested
    expect(bad.success).toBe(false);
    const missing = Customer.validate({ address: { street: '1 rue X' } }); // zip required, nested
    expect(missing.success).toBe(false);
  });
});
