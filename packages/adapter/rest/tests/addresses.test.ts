/** What an app answers over REST, and what it publishes of it, asked of a booted app. */
import { describe, expect, it } from 'vitest';
import { entity, number, optional, primary, Primary, text } from '@fougere/schema';
import { Crud, createApp, crud, frond, storageOver, type Values } from '@fougere/core';
import { answer } from '../src/app.js';
import { openApiOf } from '../src/index.js';

const memory = storageOver(() => {
  const rows = new Map<string, Values>();

  return {
    client: rows,
    get: async (key) => rows.get(key),
    has: async (key) => rows.has(key),
    set: async (key, values) => void rows.set(key, values),
    delete: async (key) => rows.delete(key),
    all: async () => [...rows.values()],
  };
});

class Post extends entity({ id: primary(), title: text(), rank: optional(number()) }) {}
class Ranked extends Post.pick('rank') {}

class PostHandler extends Crud<Post> {
  async search(input: unknown) {
    return JSON.stringify(input);
  }
  async findMany(ids: string[], ranks?: number[]) {
    return JSON.stringify([ids, ranks]);
  }
  async remove(id: string) {
    return { id, title: 'gone', rank: null };
  }
  async notify(_id: string, note?: string) {
    return note ?? 'nothing';
  }
}

const { operations, ...handler } = crud(PostHandler, Post) as unknown as {
  operations: Record<string, unknown>;
};
const blog = frond('blog', {
  entities: [Post],
  handlers: [
    {
      ...handler,
      operations: {
        ...operations,
        search: { params: { input: Ranked }, output: 'string' },
        findMany: {
          params: { ids: ['string'], ranks: { type: ['number'], optional: true } },
          output: 'string',
        },
        remove: { params: { id: Primary(Post) }, output: Post },
        notify: {
          params: { id: Primary(Post), note: { type: 'string', optional: true } },
          output: 'string',
        },
      },
    },
  ] as never,
});

const boot = (fronds: unknown[] = [blog], rest: object = {}) =>
  createApp({ fronds, storageFactory: memory, protocols: { rest } } as never);
type App = Awaited<ReturnType<typeof boot>>;
const ask = async (app: App, path: string, method = 'GET') => {
  const response = await answer(
    app,
    new Request(`http://localhost${path}`, { method }),
    async () => ({}),
  );
  const said = await response?.text();

  return { status: response?.status, said: said ? JSON.parse(said) : said };
};

describe('a request', () => {
  it('is refused when a part of its address cannot be read', async () => {
    await using app = await boot();

    expect(await ask(app, '/api/blog/posts/%E0%A4%A')).toMatchObject({
      status: 400,
      said: {
        code: 'BAD_REQUEST',
        message: "'%E0%A4%A' is not a valid part of an address.",
      },
    });
  });

  it('sends a number its field admits to be null', async () => {
    await using app = await boot();

    expect(await ask(app, '/api/blog/posts/search?rank=3')).toEqual({
      status: 200,
      said: '{"rank":3}',
    });
  });

  it('sends a list by repeating its name, once or more', async () => {
    await using app = await boot();

    expect(
      (await ask(app, '/api/blog/posts/find-many?ids=a&ids=b&ranks=1&ranks=2')).said,
    ).toBe('[["a","b"],[1,2]]');
    expect((await ask(app, '/api/blog/posts/find-many?ids=a&ranks=1')).said).toBe(
      '[["a"],[1]]',
    );
  });

  it('answers HEAD as GET, without the body', async () => {
    await using app = await boot();

    expect(await ask(app, '/api/blog/posts', 'HEAD')).toEqual({ status: 200, said: '' });
    expect(await ask(app, '/api/blog/posts/none', 'HEAD')).toEqual({
      status: 404,
      said: '',
    });
  });
});

describe('the address of an operation', () => {
  it('refuses the boot when another has it, naming both and the line to write', async () => {
    class NoteHandler {
      async list() {
        return 'by tag';
      }
      async findById() {
        return 'one';
      }
    }
    const notes = frond('blog', {
      entities: [Post],
      handlers: [
        {
          ctor: NoteHandler,
          operations: {
            list: { params: { tag: 'string' }, output: 'string' },
            findById: { params: { id: Primary(Post) }, output: 'string' },
          },
        },
      ] as never,
    });

    await expect(boot([notes])).rejects.toThrow(
      /note\.list and note\.findById answer the same REST address.*'note\.findById': \{ rest: \{ path/s,
    );
  });

  it.each(['v1', '/v1/', '/v1'])('is under the prefix, stated as %s', async (prefix) => {
    await using app = await boot([blog], { prefix, openapi: {} });

    expect((await ask(app, '/v1/blog/posts')).status).toBe(200);
    expect(Object.keys((await ask(app, '/v1/openapi.json')).said.paths)).toContain(
      '/v1/blog/posts',
    );
  });
});

describe('what is published', () => {
  const published = async () => {
    await using app = await boot();

    return openApiOf(app as never).paths as Record<string, Record<string, any>>;
  };

  it('is 200 and the row for a removal answering it, 204 for one answering yes or no', async () => {
    const paths = await published();

    expect(Object.keys(paths['/api/blog/posts/{id}/remove']!.delete.responses)).toContain(
      '200',
    );
    expect(Object.keys(paths['/api/blog/posts/{id}']!.delete.responses)).toContain('204');
  });

  it('says a parameter is in the query, where it is read', async () => {
    await using app = await boot();
    const { parameters, requestBody } = (await published())[
      '/api/blog/posts/{id}/notify'
    ]!.post;

    expect(parameters).toContainEqual({
      name: 'note',
      in: 'query',
      required: false,
      schema: { type: 'string' },
    });
    expect(requestBody).toBeUndefined();
    expect((await ask(app, '/api/blog/posts/1/notify?note=read', 'POST')).said).toBe(
      'read',
    );
  });
});
