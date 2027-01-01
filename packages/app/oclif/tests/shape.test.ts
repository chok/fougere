/** What a terminal offers, read off what an operation takes. */
import { describe, expect, it } from 'vitest';
import {
  bool,
  created,
  entity,
  list,
  number,
  oneOf,
  optional,
  primary,
  ref,
  text,
  type SchemaView,
  type Shape,
} from '@fougere/schema';
import { CommandShape } from '../src/CommandShape.js';

class Shelf extends entity({ id: primary() }) {}
class Product extends entity({
  id: primary(),
  sku: text({ min: 3, description: 'Warehouse reference' }),
  unitPrice: number(),
  state: optional(oneOf('draft', 'listed', 'archived', { default: 'draft' })),
  isOpen: bool({ default: true }),
  tags: optional(list(text())),
  shelfId: optional(ref(Shelf)),
  createdAt: created(),
}) {}

const row = {
  name: 'id',
  source: { kind: 'param' as const, name: 'id', identifies: 'product' },
  optional: false,
};
const taking = (input: SchemaView, ...before: (typeof row)[]) => ({
  input,
  binding: [
    ...before,
    { name: 'input', source: { kind: 'input' as const }, optional: false },
  ],
});
const given = (...params: { name: string; shape?: Shape; optional?: boolean }[]) => ({
  binding: params.map(({ name, shape, optional = false }) => ({
    name,
    source: { kind: 'param' as const, name, shape },
    optional,
  })),
});

describe('an entity to create', () => {
  const { args, flags } = new CommandShape(taking(Product));

  it('gives its first required text by position, and the rest by flag, less what the server writes', () => {
    expect(Object.keys(args)).toEqual(['sku']);
    expect(Object.keys(flags)).toEqual([
      'unit-price',
      'state',
      'is-open',
      'tags',
      'shelf-id',
    ]);
  });

  it('says of each what the entity says', () => {
    expect(args.sku).toMatchObject({
      required: true,
      description: 'Warehouse reference',
    });
    expect(flags.state).toMatchObject({
      options: ['draft', 'listed', 'archived'],
      default: 'draft',
    });
  });

  it('can say no to what is yes by default, and repeat a list', () => {
    expect(flags['is-open']).toMatchObject({
      type: 'boolean',
      allowNo: true,
      default: true,
    });
    expect(flags.tags).toMatchObject({ multiple: true });
  });

  it('gives by position what frond.config.ts lists, an optional one included', () => {
    const stated = new CommandShape(taking(Product), ['state']);

    expect(Object.keys(stated.args)).toEqual(['state']);
    expect(stated.args.state).toMatchObject({ required: false });
    expect(Object.keys(stated.flags)).toContain('sku');
  });
});

describe('a row to change', () => {
  const shape = new CommandShape(taking(Product.partial(), row));

  it('is named by position, and nothing of it is required nor written by default', () => {
    expect(Object.keys(shape.args)).toEqual(['id']);
    expect(Object.values(shape.flags).every(({ required }) => !required)).toBe(true);
    expect(shape.flags.state).toMatchObject({ default: undefined });
    expect(shape.flags['is-open']).toMatchObject({ default: undefined });
  });

  it('is told apart from what changes in it', () => {
    expect(shape.invocation({ id: 'p1', 'unit-price': '9.5' })).toMatchObject({
      query: { id: 'p1' },
      input: { unitPrice: 9.5 },
    });
  });
});

describe('an operation that takes no entity', () => {
  it('asks for the primary when its contract admits nothing else', () => {
    expect(new CommandShape(taking(Product.pick('id'))).args.id).toMatchObject({
      required: true,
    });
  });

  it('offers every parameter, `user` included, and none of what the framework fills', () => {
    const { binding } = given(
      { name: 'user' },
      { name: 'max', shape: { type: 'number' }, optional: true },
    );
    const { args, flags } = new CommandShape({
      binding: [
        ...binding,
        { name: 'by', source: { kind: 'collector', typeName: 'User' }, optional: false },
      ],
    });

    expect([Object.keys(args), Object.keys(flags)]).toEqual([['user'], ['max']]);
  });

  it('lists the words a parameter takes', () => {
    expect(
      new CommandShape(given({ name: 'angle', shape: { type: 'number', enum: [0, 90] } }))
        .flags.angle,
    ).toMatchObject({ options: ['0', '90'] });
  });

  it('reads one list, whether repeated or written whole', () => {
    const shape = new CommandShape(taking(Product));

    expect(shape.invocation({ tags: ['a', 'b'] }).input).toEqual({ tags: ['a', 'b'] });
    expect(shape.invocation({ tags: ['["a","b"]'] }).input).toEqual({ tags: ['a', 'b'] });
    expect(shape.invocation({ tags: ['a'] }).input).toEqual({ tags: ['a'] });
  });

  it('says what to type after a flag', () => {
    const { flags } = new CommandShape(taking(Product));

    expect(flags['unit-price']).toMatchObject({ helpValue: '<number>' });
    expect(flags.tags).toMatchObject({ helpValue: '<text>' });
  });
});
