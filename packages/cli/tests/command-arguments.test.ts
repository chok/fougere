import { describe, it, expect } from 'vitest';
import {
  entity, primary, text, number, bool, date, oneOf, optional, ref, many, created,
} from '@fougere/schema';
import { CommandArguments } from '../src/command/CommandArguments.js';

class Other extends entity({ id: primary() }) {}

/**
 * One entity covering every branch the bridge has: a default, a closed set, a date, a
 * generated stamp, an optional, the `force` key it special-cases, a kebab name, and both
 * sides of a relation.
 */
class Wide extends entity({
  id: primary(),
  title: text(),
  slug: text({ default: 'x' }),
  count: number(),
  size: number({ default: 3 }),
  active: bool(),
  flagged: bool({ default: true }),
  status: oneOf('draft', 'published', { default: 'draft' }),
  at: date(),
  createdAt: created(),
  note: optional(text()),
  force: bool(),
  longName: text(),
  owner: ref(() => Other),
  posts: many(() => Other),
}) {}

const args = new CommandArguments(Wide.getFields()).definitions;

class Identified extends entity({ id: primary() }) {}

describe('the arguments of a command', () => {
  /**
   * An operation whose whole input is `Post.pick('id')` asks the caller to NAME a row. The axes
   * answer who may WRITE a field, and a primary is the server's — so they left this contract
   * with no argument at all, and the call answered `Unexpected argument`.
   */
  it('takes the primary when the contract admits nothing else', () => {
    const args = new CommandArguments(Identified.getFields()).definitions;

    expect(args.id).toMatchObject({ type: 'positional', required: true });
  });

  it('leaves the primary to the server when anything else is writable', () => {
    expect(Object.keys(new CommandArguments(Wide.getFields()).definitions)).not.toContain('id');
  });

  it('states every arg with its type, and nothing the axes exclude', () => {
    expect(args).toEqual({
      title: { required: true, type: 'positional' },
      slug: { required: false, default: 'x', type: 'string' },
      count: { required: true, type: 'string' },
      size: { required: false, default: '3', type: 'string' },
      active: { required: true, type: 'boolean' },
      flagged: { required: false, type: 'boolean', default: true },
      status: {
        required: false, default: 'draft', type: 'enum', options: ['draft', 'published'],
      },
      at: { required: true, type: 'string' },
      note: { required: false, type: 'string' },
      force: { required: true, type: 'boolean' },
      'long-name': { required: true, type: 'string' },
    });
  });

  it('leaves out what the server writes and what a flag cannot carry', () => {
    // `id` and `createdAt` are the storage's; `owner`/`posts` are relations, which the CLI
    // skips even though the axes admit a `ref` at ingress.
    expect(Object.keys(args)).not.toContain('id');
    expect(Object.keys(args)).not.toContain('createdAt');
    expect(Object.keys(args)).not.toContain('owner');
    expect(Object.keys(args)).not.toContain('posts');
  });

  it('makes the first required field positional, and only the first', () => {
    // `force` is required and named on purpose — it is the one key the rule excludes.
    expect(args.title?.type).toBe('positional');
    expect(args.count?.type).toBe('string');
  });

  it('gives by position what frond.config.ts lists, an optional one included', () => {
    const stated = new CommandArguments(Wide.getFields(), ['note']).definitions;

    expect(stated.note).toMatchObject({ type: 'positional', required: false });
    expect(stated.title?.type).toBe('string');
  });
});

describe('a flag is text, and the shape says what it stands for', () => {
  class Turn extends entity({ id: primary(), angle: oneOf(0, 90, 180, 270), count: number({ integer: true }) }) {}
  const args = new CommandArguments(Turn.getFields()).definitions;

  it('lists a set of numbers, the way it lists a set of strings', () => {
    expect(args.angle).toMatchObject({ type: 'enum', options: ['0', '90', '180', '270'] });
  });

  it('hands the judge a number where the shape declares one', () => {
    const input = new CommandArguments(Turn.getFields()).read({ angle: '90', count: '3' });

    expect(Turn.validate(input).success).toBe(true);
  });
});
