import { describe, it, expect } from 'vitest';
import SchemaBuilder from '@pothos/core';
import { entity, primary, text } from '@fougere/schema';
import { ListOptions, ListResult } from '@fougere/core';
import { contractOf } from '@fougere/core/node';
import { registerOperations } from '../src/OperationsConfig.js';
import { registerType } from '../src/registerTypes.js';

describe('a list op that declares ListOptions', () => {
  it('exposes the pagination arguments GraphQL builds for it', () => {
    class Post extends entity({ id: primary(), title: text() }) {}
    const builder = new SchemaBuilder({});
    const PostType = registerType(builder, { name: 'Post', entity: Post });
    builder.queryType({});

    registerOperations(builder, {
      name: 'Post',
      type: PostType,
      facade: { list: () => [] },
      operations: new Map([
        ['list', {
          kind: 'query',
          ...contractOf('list', { params: { options: { type: ListOptions, optional: true } }, output: ListResult(Post) }),
        }],
      ]) as any,
    });

    const args = builder.toSchema().getQueryType()!.getFields()['posts'].args.map((a) => a.name);
    expect(args).toEqual(expect.arrayContaining(['limit', 'offset', 'page', 'after', 'orderBy', 'order']));
  });
});
