/**
 * The decision table, checked against the validator it describes.
 *
 * Every case is posed to `InputValidator.check` — the same function the façade calls. A case whose
 * verdict the validator does not share is a case this file got wrong, and the assertion says
 * which one by carrying `why`.
 */
import { describe, it, expect } from 'vitest';
import {
  entity,
  primary,
  text,
  number,
  oneOf,
  bool,
  email,
  created,
  immutable,
  readOnly,
  list,
  InputValidator,
  Cases,
} from '../src/index.js';

class Article extends entity({
  id: primary(),
  title: text({ min: 3, max: 40 }),
  body: text({ min: 1 }),
  status: oneOf('draft', 'published'),
  views: number({ integer: true, min: 0, max: 1000 }),
  featured: bool(),
  contact: email(),
  tags: list(text({ min: 1 }), { min: 1 }),
  slug: readOnly(text()),
  reference: immutable(text({ min: 2 })),
  createdAt: created(),
}) {}

// The valid body is handed IN: deriving the cases reads the axes, inventing a value needs
// a generator, and only the second belongs outside this package.
const baseline = {
  title: 'A stated title',
  body: 'A body',
  status: 'draft',
  views: 3,
  featured: false,
  contact: 'a@b.co',
  tags: ['one'],
  reference: 'AB',
};
const table = Cases.fromSchema(Article, baseline).all;
const verdict = (body: unknown, patch: boolean) =>
  new InputValidator(Article.getFields(), { patch }).validate(body);

describe('the table', () => {
  it('is not empty — a table that silently drains proves nothing', () => {
    expect(table.length).toBeGreaterThanOrEqual(10);
  });

  it('states a valid input, a key outside the contract, and a non-object', () => {
    const reasons = table.map((one) => one.why);

    expect(reasons).toContain('a valid input');
    expect(reasons).toContain('a key outside the contract');
    expect(reasons).toContain('not an object at all');
  });

  it('covers every refusal the validator can state', () => {
    const messages = new Set<string>();
    for (const one of table) {
      const result = verdict(one.input, one.patch);
      if (!result.success)
        for (const error of result.errors)
          messages.add(error.message.replace(/\(.*\)/, '').trim());
    }

    expect(messages).toContain('Unknown field');
    expect(messages).toContain('Required');
    expect(messages).toContain('Read-only');
    expect(messages).toContain('Immutable');
    expect(messages).toContain('Expected an object');
    // The shape branch says many things; one of them is enough to prove it was reached.
    expect([...messages].some((m) => /expected|too|match|enum/i.test(m))).toBe(true);
  });
});

describe('each case', () => {
  // A string sent to a set of integers is refused by the TYPE, and the case still passed
  // while testing nothing about the set.
  it('gives a numeric set an outsider of its own type, so the set is what refuses it', () => {
    class Turn extends entity({ id: primary(), angle: oneOf(0, 90, 180, 270) }) {}
    const outside = Cases.fromSchema(Turn, { angle: 90 }).all.find(
      (one) => one.why === 'angle outside the stated set',
    );
    const result = new InputValidator(Turn.getFields(), { patch: false }).validate(
      outside!.input,
    );

    expect(typeof (outside!.input as { angle: unknown }).angle).toBe('number');
    expect(result.success).toBe(false);
    expect(JSON.stringify(result)).toContain('0,90,180,270');
  });

  it('gets from the validator the verdict it states', () => {
    for (const one of table) {
      const result = verdict(one.input, one.patch);

      expect(
        Cases.holds(one.expect, result),
        `${one.why} → ${JSON.stringify(result)}`,
      ).toBe(true);
    }
  });
});

describe('the guard on the validator itself', () => {
  it('names every refusal branch, so a new one cannot be added in silence', () => {
    // If the validator grows a branch, this fails naming it, and the table above has to state
    // the case that reaches it. Two refusals stay out on purpose: a value refused by its
    // own shape carries the engine's message, and a named boundary codec carries user
    // code's — neither is structural, and neither can be enumerated ahead of time.
    expect(Cases.refusals).toEqual([
      'Expected an object',
      'Unknown field',
      'Required',
      'Read-only',
      'Immutable',
      'Given twice',
    ]);
  });
});
