/**
 * `declares` is the ONE facade for everything a schema states about itself, open wherever a
 * schema is. `entity(fields, …)` is the same statement written where the fields are.
 *
 * Before it, a derivation could state NONE of them: `Post.extend({ body })` answered
 * `undefined` to `getAdapters()` and to `getUnique()`, so a field the extend added could
 * never receive a per-adapter entry nor join a composite group.
 */
import { describe, it, expect } from 'vitest';
import { Card, Role, entity, primary, text } from '../src/index.js';

declare module '../src/entity/FougereEntityAdapters.js' {
  interface FougereEntityAdapters<K extends string> {
    warehouse?: Partial<Record<K, { columnType?: string }>>;
  }
}

class Post extends entity(
  { id: primary(), tenantId: text(), title: text() },
  { adapters: { warehouse: { title: { columnType: 'text' } } } },
) {}

describe('what a derivation may now state about itself', () => {
  it('names an adapter entry for a field the extend added', () => {
    const stated = Post.extend({ slug: text() })
      .declares({ adapters: { warehouse: { slug: { columnType: 'citext' } } } })
      .getAdapters();

    expect(stated?.warehouse?.slug).toEqual({ columnType: 'citext' });
  });

  it('declares a composite group over a field the extend added', () => {
    const grouped = Post.extend({ slug: text() }).declares({
      unique: [['tenantId', 'slug']],
    });

    expect(grouped.getUnique()).toEqual([['tenantId', 'slug']]);
  });

  /**
   * `unique` constrains the rows and `index` says how they are reached — two decisions, and
   * neither implies the other. A group of ONE is the word on the field, which is what lets a
   * derivation drop it with its field; a group of several is kept whole.
   */
  it('declares index groups beside unique ones, and a group of one lands on the field', () => {
    const stated = Post.extend({ slug: text(), status: text() }).declares({
      unique: [['tenantId', 'slug']],
      index: [['tenantId', 'status'], ['title']],
    });

    expect(stated.getUnique()).toEqual([['tenantId', 'slug']]);
    expect(stated.getIndex()).toEqual([['tenantId', 'status']]);
    expect(new Role(stated.getFields().title).index).toBe(true);
    expect(new Role(stated.getFields().status).index).toBe(false);

    const rebuilt = Card.fromDescriptor(
      Card.fromSchema(stated, 'post').descriptor,
    ).toSchema();
    expect(rebuilt.getIndex()).toEqual([['tenantId', 'status']]);
    expect(new Role(rebuilt.getFields().title!).index).toBe(true);
  });

  it('refuses an index group naming a field the entity does not declare', () => {
    // @ts-expect-error — 'nope' is not a field of this entity
    expect(() => Post.declares({ index: [['tenantId', 'nope']] })).toThrow(
      /index: \[tenantId, nope\] names 'nope', which the entity does not declare/,
    );
  });

  it('keeps the fields it was handed, so the type does not move', () => {
    const stated = Post.anchor();

    expect(Object.keys(stated.getFields())).toEqual(['id', 'tenantId', 'title']);
  });
});

describe('how a declaration folds into what the schema already states', () => {
  it('merges per adapter, per field — the later spelling wins', () => {
    const stated = Post.declares({
      adapters: {
        warehouse: {
          title: { columnType: 'tsvector' },
          tenantId: { columnType: 'uuid' },
        },
      },
    }).getAdapters();

    expect(stated?.warehouse).toEqual({
      title: { columnType: 'tsvector' },
      tenantId: { columnType: 'uuid' },
    });
  });

  it('carries what it does not mention', () => {
    expect(Post.anchor().getAdapters()?.warehouse?.title).toEqual({ columnType: 'text' });
  });

  it('sets `previous`, which no derivation gesture propagates', () => {
    expect(Post.declares({ previous: { title: 'headline' } }).previous).toEqual({
      title: 'headline',
    });
    expect(
      Post.declares({ previous: { title: 'headline' } }).pick('title').previous,
    ).toBeUndefined();
  });

  it('leaves the origin alone — re-rooting is what anchoring does, and it does it downstream', () => {
    const stated = Post.pick('id', 'title').anchor();

    expect(stated.derivation?.source).toBe(Post);
    expect(stated.derivation?.nameOf).toEqual({
      id: 'id',
      tenantId: undefined,
      title: 'title',
    });
  });
});

describe('what the facade refuses', () => {
  it('an adapter entry addressing a field the schema does not carry', () => {
    expect(() =>
      // @ts-expect-error — 'nope' is not a field of this schema
      Post.declares({ adapters: { warehouse: { nope: { columnType: 'x' } } } }),
    ).toThrow(/declares\(\): unknown field `nope`/);
  });

  it('a `previous` entry addressing a field the schema does not carry', () => {
    expect(() =>
      // @ts-expect-error — 'nope' is not a field of this schema
      Post.declares({ previous: { nope: 'old' } }),
    ).toThrow(/declares\(\): unknown field `nope`/);
  });

  it('an adapter statement not addressed by field at all', () => {
    expect(() =>
      // @ts-expect-error — the registry says an object keyed by field
      Post.declares({ adapters: { warehouse: 'tsvector' } }),
    ).toThrow(/adapters\.warehouse: expected an object keyed by field name/);
  });

  it('a unique group naming a field the schema does not carry', () => {
    // @ts-expect-error — 'nope' is not a field of this schema
    expect(() => Post.declares({ unique: [['tenantId', 'nope']] })).toThrow(
      /which the entity does not declare/,
    );
  });
});

describe('`entity(fields, …)` is the short form of the same statement', () => {
  const declared = {
    adapters: { warehouse: { title: { columnType: 'tsvector' } } },
  } as const;

  it('lands the same adapters either way', () => {
    class AtDeclaration extends entity({ id: primary(), title: text() }, declared) {}
    const afterwards = entity({ id: primary(), title: text() }).declares(declared);

    expect(afterwards.getAdapters()).toEqual(AtDeclaration.getAdapters());
  });

  it('carries a composite group it does not mention, and clears one on an empty list', () => {
    const Article = entity(
      { tenant: text(), title: text() },
      { unique: [['tenant', 'title']] },
    );

    expect(Article.declares({ previous: { title: 'headline' } }).getUnique()).toEqual([
      ['tenant', 'title'],
    ]);
    expect(Article.declares({ unique: [] }).getUnique()).toEqual([]);
  });

  it('tells two groups apart when a field name carries a space', () => {
    const Spaced = entity(
      { 'a b': text(), c: text(), a: text(), 'b c': text() },
      {
        unique: [
          ['a b', 'c'],
          ['a', 'b c'],
        ],
      },
    );

    expect(Spaced.getUnique()).toEqual([
      ['a b', 'c'],
      ['a', 'b c'],
    ]);
  });

  it('refuses the same unknown field either way', () => {
    // @ts-expect-error — 'nope' is not a field of this entity
    expect(() => entity({ id: primary() }, { previous: { nope: 'old' } })).toThrow(
      /unknown field `nope`/,
    );
    const declared = entity({ id: primary() });
    // @ts-expect-error — 'nope' is not a field of this entity
    expect(() => declared.declares({ previous: { nope: 'old' } })).toThrow(
      /unknown field `nope`/,
    );
  });
});

describe('declares() on an entity that has groups already', () => {
  const Stock = entity({ shop: text(), sku: text() }, { unique: [['shop', 'sku']] });

  it('keeps those of the kind it does not mention', () => {
    const indexed = Stock.declares({ index: [['sku', 'shop']] });
    expect(indexed.getUnique()).toEqual([['shop', 'sku']]);
    expect(indexed.getIndex()).toEqual([['sku', 'shop']]);
  });

  it('takes them away when told so', () => {
    expect(Stock.declares({ unique: [] }).getUnique()).toEqual([]);
  });
});
