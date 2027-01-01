import { describe, it, expect, vi } from 'vitest';
import { graphql } from 'graphql';
import SchemaBuilder from '@pothos/core';
import { entity, primary, text } from '@fougere/schema';
import { ListOptions, ListResult, type InvocationContext } from '@fougere/core';
import { WrittenOperation } from '@fougere/core/node';
import { registerOperations, registerType } from '../src/pothos-entry.js';

const contractOf = (...args: ConstructorParameters<typeof WrittenOperation>) =>
  new WrittenOperation(...args).contract();

describe('a list op that declares ListOptions', () => {
  function schemaFor(list: (invocation: InvocationContext) => unknown) {
    class Post extends entity({ id: primary(), title: text() }) {}
    const builder = new SchemaBuilder({});
    const PostType = registerType(builder, { name: 'Post', entity: Post });
    builder.queryType({});

    registerOperations(builder, {
      name: 'Post',
      type: PostType,
      facade: { list },
      operations: new Map([
        [
          'list',
          {
            kind: 'query',
            ...contractOf('list', {
              params: { options: { type: ListOptions, optional: true } },
              output: ListResult(Post),
            }),
          },
        ],
      ]),
    });

    return builder.toSchema();
  }

  it('takes the fields of its rows, and how it is paged and sorted in one input', () => {
    const schema = schemaFor(() => []);
    const names = schema
      .getQueryType()!
      .getFields()
      .posts!.args.map((argument) => argument.name);
    const paged = schema.getType('Pagination') as unknown as { getFields(): object };
    expect(names.sort()).toEqual(['id', 'pagination', 'title']);
    expect(Object.keys(paged.getFields()).sort()).toEqual([
      'after',
      'count',
      'limit',
      'offset',
      'order',
      'orderBy',
      'page',
    ]);
  });

  it('counts in the same call when the caller asks for `count`, as REST does', async () => {
    const list = vi.fn(() => ({ items: [], total: 0 }));
    const answer = await graphql({
      schema: schemaFor(list),
      source:
        '{ posts(pagination: { limit: 2, count: true }) { items { title } total } }',
    });

    expect(answer.errors).toBeUndefined();
    expect(answer.data?.posts).toEqual({ items: [], total: 0 });
    expect(list).toHaveBeenCalledExactlyOnceWith({
      params: {},
      query: { limit: 2, count: true },
      input: undefined,
      state: {},
    });
  });
});
