import { describe, expect, it } from 'vitest';
import {
  Boundaries,
  Field,
  Generators,
  InputValidator,
  StringFormats,
  Visibility,
  created,
  date,
  entity,
  json,
  list,
  primary,
  readOnly,
  ref,
  text,
  writeOnly,
  type Shape,
} from '../src/index.js';

class Person extends entity({ name: text(), password: writeOnly(text()) }) {}
class Team extends entity({ boss: json(Person), members: list(json(Person)) }) {}

const anne = { name: 'Anne', password: 'secret' };
const isHidden = (field: Field, value: unknown) =>
  expect(
    JSON.stringify(new Visibility({ field }).encode({ field: value })),
  ).not.toContain('secret');
const send = (shape: Shape, field: unknown) =>
  new InputValidator({ field: new Field({ shape }) }).validate({ field });
const refusal = (shape: Shape, field: unknown) => {
  const verdict = send(shape, field);

  return verdict.success
    ? undefined
    : `${verdict.errors[0]!.path.join('.')}: ${verdict.errors[0]!.message}`;
};

describe('a writeOnly field of an object in a field never goes out', () => {
  Boundaries.encoders.register('copy', (value) => structuredClone(value));
  const copied = { boundary: { out: { encode: 'copy' } } };

  it('with the encoding of the shape', () => {
    isHidden(json(Person), anne);
    isHidden(list(json(Person)), [anne, anne]);
    isHidden(json(Team), { boss: anne, members: [anne] });
  });

  it("with an encoder of one's own", () => {
    isHidden(json(Person).with(copied), anne);
    isHidden(list(json(Person)).with(copied), [anne, anne]);
    isHidden(json(Team).with(copied), { boss: anne, members: [anne] });
  });

  it('at a position of a list, and in a dictionary', () => {
    isHidden(new Field({ shape: { type: 'array', prefixItems: [json(Person).shape] } }), [
      anne,
    ]);
    isHidden(
      new Field({ shape: { type: 'object', additionalProperties: json(Person).shape } }),
      { boss: anne },
    );
  });

  it("with an encoder of one's own on the object that holds it", () => {
    class Company extends entity({ team: json(Team).with(copied) }) {}
    isHidden(json(Company), { team: { boss: anne, members: [anne] } });
  });
});

describe('an object written in JSON Schema, open to other keys', () => {
  const product: Shape = {
    type: 'object',
    properties: {
      price: { type: 'number', readOnly: true },
      pin: { type: 'string', writeOnly: true },
      at: { type: 'string', format: 'date-time' },
    },
  };

  it('refuses from a caller what is readOnly', () => {
    expect(refusal(product, { price: 1 })).toBe('field.price: Read-only');
  });

  it('judges what is writeOnly, and finds it when it is required', () => {
    expect(refusal(product, { pin: 7 })).toBe('field.pin: Expected string, got number.');
    expect(send({ ...product, required: ['pin'] }, { pin: '1234' }).success).toBe(true);
    expect(refusal({ ...product, required: ['pin'] }, {})).toBe('field.pin: Required');
  });

  it('keeps the keys it does not name', () => {
    expect(send(product, { pin: '1234', color: 'red' })).toEqual({
      success: true,
      data: { field: { pin: '1234', color: 'red' } },
    });
  });

  it('refuses a key it forbids', () => {
    expect(refusal({ type: 'object', properties: { x: false } }, { x: 1 })).toBeDefined();
    expect(refusal({ type: 'object', properties: { x: false } }, {})).toBeUndefined();
  });

  it('follows a reference to a definition', () => {
    const measured: Shape = {
      type: 'object',
      properties: { size: { $ref: '#/$defs/size' } },
      $defs: { size: { type: 'number' } },
    };
    expect(refusal(measured, { size: 1 })).toBeUndefined();
    expect(refusal(measured, { size: 'big' })).toBe(
      'field.size: Expected number, got string.',
    );
  });

  it('accepts a format it does not know, which JSON Schema takes for a note', () => {
    expect(
      refusal(
        { type: 'object', properties: { color: { type: 'string', format: 'color' } } },
        { color: 'red' },
      ),
    ).toBeUndefined();
  });

  it('refuses a key required and not described', () => {
    expect(refusal({ ...product, required: ['size'] }, { pin: '1' })).toContain(
      '"size" is missing',
    );
  });

  it('judges the keys it does not name by what additionalProperties says', () => {
    expect(
      refusal({ ...product, additionalProperties: { type: 'number' } }, { color: 'red' }),
    ).toContain('field.color');
  });
});

describe('a rule on the whole object or the whole list', () => {
  const contact: Shape = {
    type: 'object',
    properties: { email: { type: 'string' }, phone: { type: 'string' } },
    additionalProperties: false,
    minProperties: 1,
    maxProperties: 1,
  };

  it('counts the properties', () => {
    expect(refusal(contact, {})).toContain('does not have at least 1 properties');
    expect(refusal(contact, { email: 'a', phone: '1' })).toBeDefined();
    expect(refusal(contact, { email: 'a' })).toBeUndefined();
  });

  it('judges the names by a pattern without closing the object', () => {
    const named: Shape = {
      type: 'object',
      properties: { title: { type: 'string' } },
      propertyNames: { type: 'string', pattern: '^[a-z]+$' },
    };
    expect(refusal(named, { title: 'x', other: 'y' })).toBeUndefined();
    expect(refusal(named, { title: 'x', Other: 'y' })).toBeDefined();
  });

  it('tells two dates apart', () => {
    const field = new Field<Date[]>({
      shape: {
        type: 'array',
        items: { type: 'string', format: 'date-time' },
        uniqueItems: true,
      },
    });
    const days = [new Date(0), new Date(1)];
    expect(new InputValidator({ field }).validate({ field: days }).success).toBe(true);
    expect(
      new InputValidator({ field }).validate({ field: [days[0], days[0]] }).success,
    ).toBe(false);
  });

  it('reads the first items by their own shape', () => {
    const pair: Shape = {
      type: 'array',
      prefixItems: [{ type: 'string' }],
      items: { type: 'object', properties: { n: { type: 'number' } } },
    };
    expect(refusal(pair, ['a', { n: 1 }])).toBeUndefined();
    expect(refusal(pair, ['a', { n: 'x' }])).toBeDefined();
  });

  it('judges each text of a list by the format they have', () => {
    StringFormats.register('only-x', (value) => value === 'x');
    const field = list(text({ format: 'only-x' }));
    expect(new InputValidator({ field }).validate({ field: ['x', 'y'] })).toEqual({
      success: false,
      errors: [
        { path: ['field', '1'], message: 'String does not match format "only-x".' },
      ],
    });
  });

  it('refuses a date that is none, wherever it stands', () => {
    const none = new Date(Number.NaN);
    expect(
      new InputValidator({ field: list(date()) }).validate({ field: [none] }),
    ).toEqual({
      success: false,
      errors: [{ path: ['field', '0'], message: 'Invalid date' }],
    });
    expect(new InputValidator({ field: date() }).validate({ field: none }).success).toBe(
      false,
    );
  });

  it('is judged on the dates of code too', () => {
    const shape: Shape = {
      type: 'object',
      properties: { at: { type: 'string', format: 'date-time' } },
      minProperties: 1,
    };
    expect(send(shape, { at: new Date(0) }).success).toBe(true);
  });
});

describe('an entity in a field judges like that entity', () => {
  class Line extends entity({
    label: text({ min: 1 }),
    cost: readOnly(text()),
    day: date(),
  }) {}
  const inputs: unknown[] = [
    { label: 'a', day: '2026-01-01T00:00:00.000Z' },
    { label: '', day: '2026-01-01T00:00:00.000Z' },
    { label: 'a' },
    {},
    'x',
    { label: 'a', day: 'demain' },
    { label: 'a', day: '2026-01-01T00:00:00.000Z', cost: '1' },
    { label: 'a', day: '2026-01-01T00:00:00.000Z', extra: 1 },
  ];

  it.each(inputs.map((input) => [JSON.stringify(input), input]))('%s', (_text, input) => {
    expect(
      new InputValidator({ line: json(Line) }).validate({ line: input }).success,
    ).toBe(Line.validate(input).success);
  });
});

describe('a declaration refused', () => {
  class User extends entity({ id: primary(), at: created() }) {}

  it.each([null, false, 0, ''])('takes no onDelete that is not one: %s', (onDelete) => {
    expect(() => ref(User, { onDelete: onDelete as never })).toThrow(
      'role.relation.onDelete',
    );
  });

  it('leaves no generator behind', () => {
    expect(() => primary({ generate: ['left', () => 'x'], nope: 1 } as never)).toThrow(
      "Unknown option 'nope'",
    );
    expect(Generators.find('left')).toBeUndefined();
  });
});

describe('a text format', () => {
  it('is the one registered now, for a field already used', () => {
    StringFormats.register('letter', (value) => value === 'A');
    const field = text({ format: 'letter' });
    const accepts = (value: string) =>
      new InputValidator({ field }).validate({ field: value }).success;
    expect([accepts('A'), accepts('B')]).toEqual([true, false]);

    StringFormats.register('letter', (value) => value === 'B', { force: true });
    expect([accepts('A'), accepts('B')]).toEqual([false, true]);
  });
});
