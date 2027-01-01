import { describe, expect, it } from 'vitest';
import { IdentityCardReader, CARD_FORMAT } from '../src/index.js';

const post = {
  type: 'object',
  properties: { id: { type: 'string' } },
  'x-fougere-version': 1,
};
const cardOf = (op: Record<string, unknown>, format?: string) => ({
  ...(format && { 'x-fougere-card': format }),
  fronds: [
    {
      name: 'blog',
      entities: [],
      facades: [{ name: 'post', ops: [{ params: [], ...op }] }],
      events: [],
    },
  ],
});
const judged = (op: Record<string, unknown>, format?: string) => () =>
  IdentityCardReader.read(cardOf(op, format), 'The card');

describe('an op on a card is judged, whoever wrote the card', () => {
  it('lets a whole op through', () => {
    expect(
      judged({
        name: 'find',
        kind: 'query',
        cardinality: 'one',
        output: post,
        errors: [{ code: 'NOT_FOUND', kind: 'NOT_FOUND' }],
      }),
    ).not.toThrow();
  });

  it.each([
    ['an op with no name', { kind: 'query' }, /fronds\.'blog'\.facades\.'post'\.ops\.0/],
    ['an op with no kind', { name: 'find' }, /ops\.'find'/],
    ['a kind no version knows', { name: 'find', kind: 'banane' }, /ops\.'find'\.kind/],
    [
      'a cardinality this format does not have',
      { name: 'find', kind: 'query', cardinality: 'beaucoup' },
      /ops\.'find'\.cardinality/,
    ],
    [
      'a refusal that is no code',
      { name: 'find', kind: 'query', errors: [{ code: 'SOLD_OUT' }] },
      /ops\.'find'\.errors/,
    ],
    [
      'an op that does not say what it takes',
      { name: 'find', kind: 'query', params: undefined },
      /ops\.'find'/,
    ],
    [
      'a key this format does not have',
      { name: 'find', kind: 'query', retries: 3 },
      /ops\.'find'/,
    ],
  ])('refuses %s', (_, op, where) => {
    expect(judged(op)).toThrow(where);
  });

  it('sets aside the words a newer minor added, and judges the rest', () => {
    const [major, minor] = CARD_FORMAT.split('.').map(Number);
    const newer = `${major}.${minor! + 1}`;
    const read = IdentityCardReader.read(
      cardOf(
        {
          name: 'find',
          kind: 'query',
          cardinality: 'beaucoup',
          errors: [
            { code: 'NOT_FOUND', kind: 'NOT_FOUND' },
            { code: 'NAWAK', kind: 'NAWAK' },
          ],
          retries: 3,
        },
        newer,
      ),
      'The card',
    );

    expect(read.fronds[0]?.facades[0]?.ops[0]).toEqual({
      name: 'find',
      kind: 'query',
      errors: [
        { code: 'NOT_FOUND', kind: 'NOT_FOUND' },
        { code: 'NAWAK', kind: 'NAWAK' },
      ],
      params: [],
    });
    expect(judged({ name: 'find' }, newer)).toThrow(/ops\.'find'/);
  });

  it('keeps the parameters of an op, and judges each', () => {
    const params = [{ name: 'id', from: 'param', schema: { type: 'string' } }];

    expect(
      IdentityCardReader.read(
        cardOf({ name: 'find', kind: 'query', params }, CARD_FORMAT),
        'The card',
      ).fronds[0]?.facades[0]?.ops[0],
    ).toMatchObject({ params });
    expect(judged({ name: 'find', kind: 'query', params: [{ from: 'param' }] })).toThrow(
      /ops\.'find'\.params/,
    );
  });

  it('refuses a card written in another major, saying which', () => {
    expect(judged({ name: 'find', kind: 'query' }, '2.3')).toThrow(
      /card format 2, and this version reads format 1/,
    );
  });
});
