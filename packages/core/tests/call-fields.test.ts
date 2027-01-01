/** What a caller gives an operation, asked for one by one: a terminal, `fougere call`. */
import { describe, expect, it } from 'vitest';
import {
  bool,
  entity,
  list,
  nullable,
  number,
  oneOf,
  primary,
  readOnly,
  ref,
  text,
} from '@fougere/schema';
import { memory } from './memory.js';
import { ListQuery } from '../src/dispatch/ListQuery.js';
import { CallFields, createApp, Crud, crud, frond } from '../src/index.js';

class Author extends entity({ id: primary(), name: text() }) {}
class Post extends entity({
  id: primary(),
  title: text({ description: 'As it is read' }),
  views: number(),
  tags: list(text()),
  isOpen: bool({ default: true }),
  status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
  authorId: ref(Author),
}) {}
class PostHandler extends Crud<Post> {
  read(user: string, max: number): string {
    return `${user}${max}`;
  }
}

const fieldsOf = async (operation: string) => {
  const app = await createApp({
    storageFactory: memory,
    fronds: [
      frond('blog', {
        entities: [Author, Post],
        handlers: [
          crud(PostHandler, Post, {
            operations: {
              read: {
                params: { user: 'string', max: { type: 'number', optional: true } },
              },
            },
          }),
        ],
      }),
    ],
  });

  return new CallFields(app.fronds[0]!.handlers[0]!.operations.get(operation)!);
};
const said = ({ all }: CallFields) =>
  all.map(({ name, isRequired }) => (isRequired ? name : `${name}?`));

describe('what a caller gives', () => {
  it('to create is each field it writes, the server filling the others', async () => {
    expect(said(await fieldsOf('create'))).toEqual([
      'title',
      'views',
      'tags',
      'isOpen?',
      'authorId',
    ]);
  });

  it('to update is the row, then what changes, nothing of it required', async () => {
    const fields = await fieldsOf('update');

    expect(said(fields)).toEqual([
      'id',
      'title?',
      'views?',
      'tags?',
      'isOpen?',
      'authorId?',
    ]);
    expect(fields.all.find(({ name }) => name === 'isOpen')).not.toHaveProperty(
      'default',
    );
  });

  it('to list is how to page, sort and filter by what it sees', async () => {
    expect(said(await fieldsOf('list'))).toEqual(
      expect.arrayContaining(['limit?', 'orderBy?', 'status?', 'title?']),
    );
  });

  it('is a parameter whatever its name', async () => {
    expect(said(await fieldsOf('read'))).toEqual(['user', 'max?']);
  });
});

describe('the call it makes', () => {
  it('names the row apart from what changes in it, each text read as its field', async () => {
    const { query, input } = (await fieldsOf('update')).invocation({
      id: 'p1',
      views: '3',
      tags: ['a', 'b'],
      isOpen: 'false',
    });

    expect(query).toEqual({ id: 'p1' });
    expect(input).toEqual({ views: 3, tags: ['a', 'b'], isOpen: false });
  });

  it('gives a list its options and no body', async () => {
    expect(
      (await fieldsOf('list')).invocation({ limit: '2', status: 'draft' }),
    ).toMatchObject({ query: { limit: '2', status: 'draft' }, input: undefined });
  });

  it('filters by a yes or no, whether a door read it or sent its text', () => {
    expect(new ListQuery(Post).read({ isOpen: true })).toEqual({
      where: { isOpen: true },
    });
    expect(new ListQuery(Post).read({ isOpen: 'true' })).toEqual({
      where: { isOpen: true },
    });
  });
});

describe('a field that may be null and must be sent', () => {
  class Page extends entity({
    id: primary(),
    title: text(),
    subtitle: nullable(text()),
  }) {}
  const create = new CallFields({
    input: Page,
    binding: [{ name: 'input', source: { kind: 'input' } }],
  } as never);
  const update = new CallFields({
    input: Page.partial(),
    binding: [{ name: 'input', source: { kind: 'input' } }],
  } as never);

  it('is sent as null when a creation leaves it blank, and as nothing when a change does', () => {
    expect(said(create)).toEqual(['title', 'subtitle?']);
    expect(create.invocation({ title: 'Hi' }).input).toEqual({
      title: 'Hi',
      subtitle: null,
    });
    expect(update.invocation({ title: 'Hi' }).input).toEqual({ title: 'Hi' });
  });
});
