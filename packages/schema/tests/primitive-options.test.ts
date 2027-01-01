/** What an editor proposes and refuses in the options of a primitive: the type is the check, run by `typecheck`. */
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  bool,
  created,
  date,
  email,
  entity,
  json,
  list,
  number,
  primary,
  ref,
  text,
  updated,
  url,
  type Create,
  type Field,
} from '../src/index.js';

class Address extends entity({ street: text() }) {}

describe('the options of a primitive', () => {
  it('are its own, any other key being refused where it is written', () => {
    // @ts-expect-error `mx` is no option of text()
    expect(() => text({ min: 1, mx: 3 })).toThrow('mx');
    // @ts-expect-error `minn` is no option of number()
    expect(() => number({ minn: 1 })).toThrow('minn');
    // @ts-expect-error `format` is what email() sets
    expect(email({ max: 20, format: 'uri' }).shape).toMatchObject({ format: 'email' });
    // @ts-expect-error a text is born with a text
    expect(() => text({ default: 3 })).toThrow('default');
    // @ts-expect-error `mx` is no option of list()
    expect(() => list(text(), { mx: 1 })).toThrow('mx');
  });

  it.each<[string, () => unknown, string]>([
    [
      'text min',
      () => text({ min: 'a' as never }),
      'shape.minLength: Expected integer, got string.',
    ],
    ['text max', () => text({ max: 1.5 }), 'shape.maxLength'],
    [
      'text pattern',
      () => text({ pattern: 3 as never }),
      'shape.pattern: Expected string, got number.',
    ],
    [
      'text format',
      () => text({ format: 3 as never }),
      'shape.format: Expected string, got number.',
    ],
    [
      'number min',
      () => number({ min: '1' as never }),
      'shape.minimum: Expected number, got string.',
    ],
    [
      'number max',
      () => number({ max: '1' as never }),
      'shape.maximum: Expected number, got string.',
    ],
    [
      'number integer',
      () => number({ integer: 'yes' as never }),
      'integer must be a boolean',
    ],
    [
      'list min',
      () => list(text(), { min: 'a' as never }),
      'shape.minItems: Expected integer, got string.',
    ],
    [
      'list max',
      () => list(text(), { max: 'a' as never }),
      'shape.maxItems: Expected integer, got string.',
    ],
    [
      'ref onDelete',
      () => ref(Address, { onDelete: 'explode' as never }),
      'role.relation.onDelete: Unknown value. It takes "cascade", "restrict", "set null".',
    ],
    [
      'primary generate',
      () => primary({ generate: 3 as never }),
      'lifecycle.create.generate: Expected string, got number.',
    ],
    [
      'description',
      () => bool({ description: 3 as never }),
      'shape.description: Expected string, got number.',
    ],
    ['default', () => bool({ default: 'no' as never }), 'the default "no" is not valid'],
  ])('refuses a value of the wrong type: %s', (_option, write, message) => {
    expect(write).toThrow(message);
  });

  it('leave something to admit', () => {
    expect(() => text({ min: 120, max: 1 })).toThrow(
      'minLength 120 is above maxLength 1, so nothing fits',
    );
    expect(() => number({ min: 2, max: 1 })).toThrow('minimum 2 is above maximum 1');
    expect(() => list(text(), { min: 2, max: 1 })).toThrow(
      'minItems 2 is above maxItems 1',
    );
    expect(number({ min: 1, max: 1 }).shape).toMatchObject({ minimum: 1, maximum: 1 });
  });

  it('are listed by the type of the parameter, which is what an editor reads', () => {
    expectTypeOf<keyof NonNullable<Parameters<typeof text>[0]>>().toEqualTypeOf<
      'min' | 'max' | 'pattern' | 'format' | 'default' | 'description'
    >();
    expectTypeOf<keyof NonNullable<Parameters<typeof url>[0]>>().toEqualTypeOf<
      'min' | 'max' | 'pattern' | 'default' | 'description'
    >();
  });

  it('fill the field for whoever creates a row when one is `default`', () => {
    class Product extends entity({
      name: text({ max: 80 }),
      state: text({ default: 'new' }),
      stock: number({ default: 0 }),
      on: bool({ default: true }),
      tags: list(text(), { default: [] }),
      at: date(),
      address: json(Address),
      home: json(Address, { default: { street: 'x' } }),
      extra: json<{ a: number }>({ default: { a: 1 } }),
    }) {}
    type Required = {
      [K in keyof Create<Product>]-?: undefined extends Create<Product>[K] ? never : K;
    }[keyof Create<Product>];

    expectTypeOf<Required>().toEqualTypeOf<'name' | 'at' | 'address'>();
    expectTypeOf(json(Address)).toEqualTypeOf<Field<Address>>();
  });
});

describe('what the server writes', () => {
  class Note extends entity({
    id: primary(),
    body: text(),
    createdAt: created(),
    updatedAt: updated(),
  }) {}

  it.each(['createdAt', 'updatedAt'])('is not for a caller: %s', (name) => {
    const refused = { success: false, errors: [{ path: [name], message: 'Read-only' }] };

    expect(Note.validate({ body: 'x', [name]: '2001-01-01T00:00:00.000Z' })).toEqual(
      refused,
    );
    expect(Note.partial().validate({ [name]: '2001-01-01T00:00:00.000Z' })).toEqual(
      refused,
    );
  });
});
