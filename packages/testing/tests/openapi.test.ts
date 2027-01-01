/**
 * What REST publishes of itself: OpenAPI 3.1 read off the routes it serves — the status the door
 * answers, the schema the card already writes, the refusals the op can meet — and Scalar to read
 * it. Nothing is published unless `protocols: { rest: { openapi: true } }` says so.
 */
import { afterAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { openApiOf, PublishedApi } from '@fougere/adapter-rest';
import { answered } from './web.js';
import { ConflictError, createApp, frond, type App } from '@fougere/core';
import { testApp } from '../src/index.js';

const app = await testApp({
  root: join(import.meta.dirname, 'fixtures'),
  fronds: ['press'],
});
afterAll(() => app.dispose());

const publishing = (openapi: object) =>
  Object.create(app, {
    protocols: { value: { ...app.protocols, rest: { openapi } } },
  }) as App;

describe('the OpenAPI document', () => {
  const document = openApiOf(app);
  const collection = document.paths['/api/press/articles']!;
  const row = document.paths['/api/press/articles/{id}']!;

  it('names each route as the door serves it, under its op', () => {
    expect(Object.keys(collection).sort()).toEqual(['get', 'post']);
    expect(Object.keys(row).sort()).toEqual(['delete', 'get', 'patch']);
    expect(row.get).toMatchObject({
      operationId: 'article.findById',
      tags: ['press'],
      parameters: [{ name: 'id', in: 'path', required: true }],
    });
  });

  it('lists what a list reads off its query string: its options, and the fields it filters by', () => {
    const named = new Map(
      (
        collection.get!.parameters as {
          name: string;
          in: string;
          required: boolean;
          schema: object;
        }[]
      ).map((one) => [one.name, one]),
    );

    expect([...named.keys()]).toEqual(
      expect.arrayContaining([
        'limit',
        'offset',
        'after',
        'orderBy',
        'count',
        'title',
        'status',
        'views',
      ]),
    );
    expect(named.get('limit')).toEqual({
      name: 'limit',
      in: 'query',
      required: false,
      schema: { type: 'integer' },
    });
    expect(named.get('order')!.schema).toMatchObject({ enum: ['asc', 'desc'] });
    expect(named.get('status')!.schema).toMatchObject({ enum: ['draft', 'published'] });
    expect(named.has('where') || named.has('select')).toBe(false);
  });

  it('says the status the door answers, and the body it answers with', () => {
    expect(Object.keys(collection.post!.responses as object)).toContain('201');
    expect(Object.keys(row.delete!.responses as object)).toContain('204');
    expect(
      Object.keys(
        document.paths['/api/press/articles/{id}/remind']!.post!.responses as object,
      ),
    ).toContain('204');
    expect(
      (collection.post!.requestBody as { content: Record<string, { schema: unknown }> })
        .content['application/json']!.schema,
    ).toEqual({ $ref: '#/components/schemas/Article' });
  });

  it('lists what the op can refuse, at the status a refusal is answered with', () => {
    type Refused = {
      content: {
        'application/json': {
          schema: { allOf: [unknown, { properties: { code: { enum: string[] } } }] };
          example: { code: string };
        };
      };
    };
    const codesOf = (response: Refused | undefined) =>
      response?.content['application/json'].schema.allOf[1].properties.code.enum;
    const responses = row.get!.responses as Record<string, Refused>;
    const created = collection.post!.responses as Record<string, Refused>;

    expect(codesOf(responses['404'])).toEqual(['NOT_FOUND']);
    expect(responses['404']!.content['application/json'].example.code).toBe('NOT_FOUND');
    expect(codesOf(responses['503'])).toEqual(['SERVICE_UNAVAILABLE']);
    expect(created['404']).toBeUndefined();
    expect(codesOf(created['400'])).toEqual(['BAD_REQUEST']);
    expect(codesOf(created['422'])).toEqual(['VALIDATION_FAILED']);
  });

  it('describes a refusal by the names it is answered under', () => {
    const { ErrorRecord: refusal } = document.components.schemas as Record<
      string,
      { properties: object }
    >;

    expect(Object.keys(refusal!.properties)).toEqual(
      expect.arrayContaining(Object.keys(new ConflictError('taken').toJSON())),
    );
  });

  it('writes a schema once, as the card writes it, and says who writes each field', () => {
    const { Article: article, ArticleUpdateInput: patch } = document.components
      .schemas as Record<
      string,
      { properties: Record<string, { readOnly?: boolean }>; required?: string[] }
    >;

    expect(article).toMatchObject({
      title: 'Article',
      type: 'object',
      properties: { id: { readOnly: true }, createdAt: { readOnly: true } },
    });
    expect(patch!.required).toBeUndefined();
    expect(Object.keys(patch!.properties)).not.toContain('id');
  });
});

describe('an answer no entity describes', () => {
  class ClockHandler {
    async getZone() {
      return 'UTC';
    }
    async getHours() {
      return [1, 2];
    }
    async getParts() {
      return { hour: 3 };
    }
    async findAlarm() {
      return undefined;
    }
    async reset() {}
  }
  const none = { params: {} };

  it.each([
    ['get-zone', 'GET', '200', { type: 'string' }],
    ['get-hours', 'GET', '200', { type: 'array', items: { type: 'number' } }],
    ['get-parts', 'GET', '200', {}],
    ['find-alarm', 'GET', '200', { type: ['string', 'null'] }],
    ['reset', 'POST', '204', undefined],
  ])(
    '%s is published at the status the door answers',
    async (op, method, status, schema) => {
      await using clock = await createApp({
        protocols: { rest: {} },
        fronds: [
          frond('time', {
            handlers: [
              {
                ctor: ClockHandler,
                operations: {
                  getZone: { ...none, output: 'string' },
                  getHours: { ...none, output: ['number'] },
                  getParts: { ...none, output: { raw: '{ hour: number }' } },
                  findAlarm: { ...none, output: { type: 'string', optional: true } },
                  reset: none,
                },
              },
            ],
          }),
        ],
      });
      const path = `/api/time/clocks/${op}`;
      const published = openApiOf(clock).paths[path]![method.toLowerCase()]!
        .responses as Record<string, { content?: Record<string, { schema: unknown }> }>;

      expect(published[status]?.content?.['application/json']?.schema).toEqual(schema);
      expect(String((await answered(clock, method, path))?.status)).toBe(status);
    },
  );
});

describe('what REST publishes', () => {
  it('publishes nothing unless the config says so', () => {
    expect(new PublishedApi(app).at('GET', '/api/openapi.json')).toBeUndefined();
  });

  it('serves the document, and a page only when ui names one', async () => {
    const bare = publishing({});
    const json = await answered(bare, 'GET', '/api/openapi.json');

    expect(json).toMatchObject({ status: 200, body: { openapi: '3.1.0' } });
    expect(new PublishedApi(bare).at('GET', '/api/docs')).toBeUndefined();
  });

  it('reads the document with Swagger UI by default, every file pinned by its hash', async () => {
    const page = (await answered(publishing({ ui: true }), 'GET', '/api/docs')) as {
      body: string;
    };

    expect(page).toMatchObject({
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8' },
    });
    expect(page.body).toContain('SwaggerUIBundle({ url: "/api/openapi.json"');
    expect(page.body).toMatch(
      /<link rel="stylesheet" href="[^"]+swagger-ui\.css" integrity="sha384-/,
    );
    expect(page.body.match(/integrity="sha384-/g)).toHaveLength(2);
  });

  it('reads it with Scalar when named, its telemetry off', () => {
    const page = new PublishedApi(publishing({ ui: 'scalar' })).at('GET', '/api/docs')!;

    expect(page.data).toContain('telemetry: false');
    expect(page.data).toContain('integrity="sha384-');
  });
});
