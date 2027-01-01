import SchemaBuilder from '@pothos/core';
import { describe, expect, it } from 'vitest';
import type { PresenterFieldMeta } from '@fougere/core';
import { entity, primary, text } from '@fougere/schema';
import { registerType } from '../src/pothos-entry.js';
import { registerAll } from '../src/index.js';
import { served } from './served.js';

/**
 * A computed field says how MANY values it carries.
 *
 * A presenter method is handed the page and answers one value per row, so the outer array
 * level of its return type is the page — what remains is the field's own arity. Nothing
 * measured that remainder, so `tags(posts: Post[]): string[][]` read exactly like
 * `excerpt(posts: Post[]): string[]` and both were announced as a lone `String`: a client
 * asking for `tags` got a schema saying one value where the row carried several.
 *
 * The scan reads it (`output`, a list or not); this file is
 * the projection reading it.
 */
class Post extends entity({ id: primary(), body: text() }) {}

function fieldsOfPost(fields: PresenterFieldMeta[]) {
  const builder = new SchemaBuilder({});
  builder.queryType({ fields: (t: any) => ({ ok: t.boolean({ resolve: () => true }) }) });
  registerType(builder, {
    name: 'Post',
    entity: Post,
    // The instance is only read for `typeof … === 'function'`; the values come off the row.
    presenter: Object.fromEntries(fields.map(({ name }) => [name, () => []])) as never,
    presenterFields: fields,
  });

  return (builder.toSchema().getTypeMap().Post as any).getFields();
}

describe('the arity of a computed field', () => {
  it('announces a list where the field emits several values per row', () => {
    const fields = fieldsOfPost([
      { name: 'tags', output: ['string'] },
      { name: 'scores', output: ['number'] },
      { name: 'flags', output: ['boolean'] },
    ]);

    // The list is nullable, its items are not — the same shape an entity's own list field
    // gets (`fieldToGraphQL`, case 'array'), so a computed list reads like any other list.
    expect(String(fields.tags.type)).toBe('[String!]');
    expect(String(fields.scores.type)).toBe('[Float!]');
    expect(String(fields.flags.type)).toBe('[Boolean!]');
  });

  it('leaves a single value alone', () => {
    const fields = fieldsOfPost([
      { name: 'excerpt', output: 'string' },
      { name: 'wordCount', output: 'number' },
      { name: 'isLong', output: 'boolean' },
    ]);

    expect(String(fields.excerpt.type)).toBe('String');
    expect(String(fields.wordCount.type)).toBe('Float');
    expect(String(fields.isLong.type)).toBe('Boolean');
  });

  it('serves the value the row carries, list or not', async () => {
    const fields = fieldsOfPost([{ name: 'tags', output: ['string'] }]);

    expect(await fields.tags.resolve({ id: '1', tags: ['a', 'b'] }, {}, {}, {})).toEqual([
      'a',
      'b',
    ]);
  });

  /**
   * The measurement is taken by the scan and read by `registerType`; between them sits
   * `registerAll`, which hands the scanned `fieldMeta` over. This package is deliberately
   * free of `@fougere/core`, so a real scan cannot be run here — what is covered is the
   * hand-off, on the shape the scanner produces.
   */
  it('carries the measured arity from the scanned frond to the type', () => {
    const app = {
      fronds: [
        {
          name: 'blog',
          entities: [{ name: 'post', entityClass: Post }],
          handlers: [{ address: 'post', operations: new Map() }],
          presenters: [
            {
              entityName: 'post',
              fields: ['tags', 'excerpt'],
              fieldMeta: [
                { name: 'tags', output: ['string'] },
                { name: 'excerpt', output: 'string' },
              ],
            },
          ],
        },
      ],
      resolve: () => ({ tags: () => [], excerpt: () => [] }),
      presenterFor: () => ({ tags: () => [], excerpt: () => [] }),
      facadeFor: () => ({ list: async () => [] }),
      operationsFor(this: any, address: string) {
        return served(
          this.facadeFor(address),
          this.fronds
            .flatMap((frond: any) => frond.entities)
            .find((entity: any) => entity.name === address)?.entityClass,
        );
      },
    };

    const builder = new SchemaBuilder({});
    builder.queryType({});
    builder.mutationType({});
    registerAll(builder, app as never);

    const fields = (builder.toSchema().getTypeMap().BlogPost as any).getFields();
    expect(String(fields.tags.type)).toBe('[String!]');
    expect(String(fields.excerpt.type)).toBe('String');
  });
});
