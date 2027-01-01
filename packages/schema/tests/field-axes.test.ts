import {
  Card,
  created,
  entity,
  Generators,
  immutable,
  indexed,
  InputValidator,
  list,
  nullable,
  number,
  oneOf,
  optional,
  primary,
  Role,
  Shapes,
  text,
  unique,
  updated,
} from '../src/index.js';
import { describe, it, expect } from 'vitest';
// The read half is the framework's own business, so the barrel no longer carries it.

// ─── `Shapes.nullable` / `Shapes.withoutNull` — the two gates of the union, per shape genre ──

describe('Shapes.nullable — null enters the grammar', () => {
  it('scalar: the type becomes the [T, null] union', () => {
    expect(Shapes.nullable({ type: 'string' }).type).toEqual(['string', 'null']);
    expect(Shapes.nullable({ type: 'integer' }).type).toEqual(['integer', 'null']);
    expect(Shapes.nullable({ type: 'boolean' }).type).toEqual(['boolean', 'null']);
  });

  it('enum: null joins the closed value set too', () => {
    const s = Shapes.nullable({ type: 'string', enum: ['a', 'b'] });
    expect(s.type).toEqual(['string', 'null']);
    expect((s as { enum?: readonly (string | null)[] }).enum).toEqual(['a', 'b', null]);
  });

  it('array/object: the union wraps the container, items/properties untouched', () => {
    const arr = Shapes.nullable({ type: 'array', items: { type: 'string' } });
    expect(arr.type).toEqual(['array', 'null']);
    expect((arr as { items: object }).items).toEqual({ type: 'string' });
  });

  it('is idempotent', () => {
    const once = Shapes.nullable({ type: 'string', enum: ['a'] });
    const twice = Shapes.nullable(once);
    expect(twice).toEqual(once);
  });

  it('keeps constraints on the base type', () => {
    expect(Shapes.nullable({ type: 'string', minLength: 3 })).toEqual({
      type: ['string', 'null'],
      minLength: 3,
    });
  });
});

describe('Shapes.withoutNull — the single customs post for readers', () => {
  it('splits the union back into base + nullable', () => {
    const shape = { type: ['integer', 'null'], minimum: 0 } as never;
    expect(Shapes.isNullable(shape)).toBe(true);
    expect(Shapes.withoutNull(shape)).toEqual({ type: 'integer', minimum: 0 });
  });

  it('a scalar shape is its own base, not nullable', () => {
    const shape = { type: 'string' as const };
    expect(Shapes.isNullable(shape)).toBe(false);
    expect(Shapes.withoutNull(shape)).toBe(shape);
  });

  it('strips null from enum in the base', () => {
    const base = Shapes.withoutNull(
      Shapes.nullable({ type: 'string', enum: ['a', 'b'] }),
    );
    expect((base as { enum?: readonly (string | null)[] }).enum).toEqual(['a', 'b']);
  });

  it('no shape → no base, not nullable (a many relation)', () => {
    expect([Shapes.withoutNull(undefined), Shapes.isNullable(undefined)]).toEqual([
      undefined,
      false,
    ]);
  });

  it('isNullable is the sugar for the flag', () => {
    expect(Shapes.isNullable(Shapes.nullable({ type: 'string' }))).toBe(true);
    expect(Shapes.isNullable({ type: 'string' })).toBe(false);
    expect(Shapes.isNullable(undefined)).toBe(false);
  });

  // Read off the BASE, so the `[T,'null']` union answers like the bare type — which is
  // exactly what a caller comparing `shape.type` by hand gets wrong in silence.
  it('answers the type a projection dispatches on, through the nullable form too', () => {
    expect(Shapes.typeOf({ type: 'integer' })).toBe('integer');
    expect(Shapes.typeOf({ type: 'number' })).toBe('number');
    expect(Shapes.typeOf(Shapes.nullable({ type: 'number' }))).toBe('number');
    expect(Shapes.typeOf({ type: 'boolean' })).toBe('boolean');
    expect(Shapes.typeOf({ type: 'object' })).toBe('object');
    expect(Shapes.typeOf({ type: 'array' })).toBe('array');
  });

  it('tells a string apart three ways, which is all this package adds to the standard', () => {
    expect(Shapes.typeOf({ type: 'string' })).toBe('text');
    expect(Shapes.typeOf({ type: 'string', format: 'email' })).toBe('text');
    expect(Shapes.typeOf({ type: 'string', format: 'date-time' })).toBe('date');
    expect(Shapes.typeOf(Shapes.nullable({ type: 'string', format: 'date-time' }))).toBe(
      'date',
    );
    expect(Shapes.typeOf({ type: 'string', enum: ['draft', 'live'] })).toBe('choice');
    expect(Shapes.typeOf(Shapes.nullable({ type: 'string', enum: ['draft'] }))).toBe(
      'choice',
    );
    // An empty set closes nothing, so it is a string like any other.
    expect(Shapes.typeOf({ type: 'string', enum: [] })).toBe('text');
  });

  it('answers nothing for a field that states no shape', () => {
    expect(Shapes.typeOf(undefined)).toBeUndefined();
  });
});

// ─── The quadrant — presence × nullity, independently composable ──

describe('quadrant présence × nullité', () => {
  it('nullable(): null legal, field still REQUIRED (the new quadrant)', () => {
    const fields = { note: nullable(text()) };
    expect(new InputValidator(fields).validate({}).success).toBe(false); // absent → Required
    expect(new InputValidator(fields).validate({ note: null }).success).toBe(true); // explicit null legal
    expect(new InputValidator(fields).validate({ note: 'x' }).success).toBe(true);
  });

  it('optional(): null legal AND absence permitted', () => {
    const fields = { note: optional(text()) };
    const absent = new InputValidator(fields).validate({});
    expect(absent.success).toBe(true);
    if (absent.success) expect('note' in absent.data).toBe(false); // omitted, not nulled
    expect(new InputValidator(fields).validate({ note: null }).success).toBe(true);
  });

  it('bare field: null illegal, absence illegal', () => {
    const fields = { note: text() };
    expect(new InputValidator(fields).validate({}).success).toBe(false);
    expect(new InputValidator(fields).validate({ note: null }).success).toBe(false);
  });

  it('nullable(oneOf(...)): null joins the enum, other values stay constrained', () => {
    const fields = { status: nullable(oneOf('pending', 'paid')) };
    expect(new InputValidator(fields).validate({ status: null }).success).toBe(true);
    expect(new InputValidator(fields).validate({ status: 'paid' }).success).toBe(true);
    expect(new InputValidator(fields).validate({ status: 'nope' }).success).toBe(false);
  });

  it('nullable(number(...)): constraints apply to the base type only, null passes', () => {
    const fields = { n: nullable(number({ min: 0, integer: true })) };
    expect(new InputValidator(fields).validate({ n: null }).success).toBe(true);
    expect(new InputValidator(fields).validate({ n: 3 }).success).toBe(true);
    expect(new InputValidator(fields).validate({ n: -1 }).success).toBe(false);
    expect(new InputValidator(fields).validate({ n: 1.5 }).success).toBe(false);
  });

  it('nullable elements inside a list validate natively', () => {
    const fields = { tags: list(nullable(text({ min: 1 }))) };
    expect(new InputValidator(fields).validate({ tags: ['a', null] }).success).toBe(true);
    expect(new InputValidator(fields).validate({ tags: [''] }).success).toBe(false);
  });
});

// ─── Generator registry — named tokens, loud failure ──

describe('Generators — custom generators travel by name', () => {
  it('a registered name resolves to its function', () => {
    Generators.register('monId', () => 'fixed-id');
    expect(Generators.resolve('monId')()).toBe('fixed-id');
  });

  it('an unknown name is refused, and the message lists what this process answers', () => {
    expect(() => Generators.resolve('jamais-vu')).toThrow(
      /Unknown generator 'jamais-vu'.*cuid2/s,
    );
  });

  it('primary({ generate: [name, fn] }) registers and names in one gesture', () => {
    const f = primary({ generate: ['tupleId', () => 'from-tuple'] });
    expect(f.lifecycle?.create).toEqual({ generate: 'tupleId' });
    expect(Generators.resolve('tupleId')()).toBe('from-tuple');
  });
});

// ─── Wire — the union IS the wire form, extension carries the normal forms ──

describe('descriptor carries the axes verbatim', () => {
  it('nullable() folds into the type union on the wire, and required keeps the field', async () => {
    const { Card } = await import('../src/index.js');
    class Memo extends entity({ id: primary(), note: nullable(text()) }) {}
    const card = Card.fromSchema(Memo, 'memo').descriptor;
    expect(card.properties.note!.type).toEqual(['string', 'null']);
    expect(card.required).toContain('note'); // nullable-but-required survives the wire
  });
});

// ─── role.unique / role.index — the axis members storage realizes ──

describe('unique / indexed — declared here, enforced by the storage', () => {
  class Account extends entity({
    id: primary(),
    email: unique(text()),
    city: indexed(optional(text())),
    bio: optional(text()),
  }) {}

  const fields = Account.getFields();

  it('sets the role flag and leaves every other axis alone', () => {
    // `entity()` names the carrier, so a group of one arrives already resolved — the live
    // schema and a reconstructed one now answer the same thing.
    expect(new Role(fields.email!).unique).toBe(true);
    expect(fields.city.role?.index).toBe(true);
    expect(new Role(fields.city).index).toBe(true);
    expect(new Role(fields.bio).index).toBe(false);
    // The wrapper composes: `indexed(optional(...))` keeps the optionality.
    expect(fields.city.lifecycle?.create).toBe('optional');
    expect(new Role(fields.bio).unique).toBe(false);
  });

  /**
   * The shape is untouched, and that is the point: uniqueness is not a property of a
   * value. Judging one input can never see the other rows, so `validate` must stay
   * silent about it — a collision is the database's answer, not the validator's.
   */
  it('does not make the validator refuse a duplicate — it cannot see the other rows', () => {
    expect(Account.validate({ id: 'a', email: 'x@y.z' }).success).toBe(true);
    expect(Account.validate({ id: 'b', email: 'x@y.z' }).success).toBe(true);
  });

  it('travels on the card, both ways', () => {
    const card = Card.fromSchema(Account, 'account').descriptor;
    // Members are NAMED on the wire: a consumer reads the constraint without having to
    // know which property the group hangs on.
    expect(card.properties.email!['x-fougere']).toMatchObject({
      role: { unique: [['email']] },
    });
    expect(card.properties.city!['x-fougere']).toMatchObject({
      role: { index: [['city']] },
    });

    const rebuilt = Card.fromDescriptor(card).toSchema();
    expect(new Role(rebuilt.getFields().email!).unique).toBe(true);
    expect(rebuilt.getFields().city!.role?.index).toBe(true);
    // A constraint of one is not a composite — it is fully stated by the field itself.
    expect(rebuilt.getUnique()).toEqual([]);
  });
});

// ─── la composition du vocabulaire — un mot est une composition d'axes ──

describe('vocabulary — a word states axis members, and a contradiction is refused', () => {
  it('composes when the members differ', () => {
    expect(indexed(unique(text())).role).toMatchObject({ index: true });
  });

  it('composes when both state the SAME value — saying it twice is not a contradiction', () => {
    expect(immutable(created()).lifecycle).toEqual({
      create: 'now',
      update: 'forbidden',
    });
  });

  it('refuses two words that state the same member differently, naming it', () => {
    // `updated()` re-stamps at every write, `immutable` forbids the write. One used to win
    // in silence, and which one depended on the nesting order.
    expect(() => immutable(updated())).toThrow(/lifecycle\.update/);
  });

  it('`optional` is the weakest create rule, so it refines instead of colliding', () => {
    expect(optional(text({ default: 'draft' })).lifecycle?.create).toEqual({
      value: 'draft',
    });
    expect(optional(created()).lifecycle?.create).toBe('now');
  });
});

describe('Shapes.fromText — what a form or a flag hands back is text', () => {
  it('reads a number where the shape declares one, the nullable form included', () => {
    expect(Shapes.fromText({ type: 'integer' }, '12')).toBe(12);
    expect(Shapes.fromText({ type: 'number' }, '9.5')).toBe(9.5);
    expect(
      Shapes.fromText({ type: ['integer', 'null'], enum: [0, 90, null] }, '90'),
    ).toBe(90);
  });

  it('leaves what does not read as one for the judge to refuse by name', () => {
    expect(Shapes.fromText({ type: 'integer' }, 'abc')).toBe('abc');
    expect(Shapes.fromText({ type: 'integer' }, 'Infinity')).toBe('Infinity');
    expect(Shapes.fromText({ type: 'integer' }, '')).toBe('');
  });

  it('reads a boolean in its four words, and JSON where the shape is an object or a list', () => {
    expect(Shapes.fromText({ type: 'boolean' }, 'true')).toBe(true);
    expect(Shapes.fromText({ type: 'boolean' }, '0')).toBe(false);
    expect(Shapes.fromText({ type: 'boolean' }, 'yes')).toBe('yes');
    expect(Shapes.fromText({ type: 'array' }, '["a",1]')).toEqual(['a', 1]);
    expect(Shapes.fromText({ type: 'object' }, '{"a":1}')).toEqual({ a: 1 });
    expect(Shapes.fromText({ type: 'object' }, '{a')).toBe('{a');
  });

  it('touches nothing the shape does not declare a number', () => {
    expect(Shapes.fromText({ type: 'string' }, '12')).toBe('12');
    expect(Shapes.fromText({ type: 'integer' }, 12)).toBe(12);
    expect(Shapes.fromText(undefined, '12')).toBe('12');
  });
});
