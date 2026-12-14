/** A list asked over GraphQL answers what the same list asked over REST answers. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import '@fougere/adapter-graphql';
import { answered } from './web.js';
import { testApp } from '../src/index.js';

const app = await testApp({ root: join(import.meta.dirname, 'fixtures'), fronds: ['press'] });
afterAll(() => app.dispose());

const graphql = async (query: string) => (await answered(app, 'POST', '/graphql', { body: { query } }))?.body as any;
const rest = async (path: string) => (await answered(app, 'GET', `/api/press${path}`))?.body as any;

beforeAll(async () => {
  for (const title of ['ccc', 'aaa', 'bbb']) {
    await graphql(`mutation { createArticle(input: { title: "${title}", body: "x", status: draft, views: 0 }) { id } }`);
  }
});

describe('a list over GraphQL', () => {
  it('takes as many rows as `limit` says, and knows there are more', async () => {
    const { data } = await graphql('{ articles(limit: 1, count: true) { items { title } total hasMore } }');
    const page = await rest('/articles?limit=1&count=true');

    expect(data.articles.items).toHaveLength(1);
    expect(data.articles.hasMore).toBe(true);
    expect(data.articles.total).toBe(3);
    expect(data.articles.items).toEqual(page.items.map(({ title }: any) => ({ title })));
  });

  it('orders as REST orders', async () => {
    const { data } = await graphql('{ articles(orderBy: "title", order: "desc") { items { title } } }');

    expect(data.articles.items.map(({ title }: any) => title)).toEqual(['ccc', 'bbb', 'aaa']);
  });

  it('skips as REST skips', async () => {
    const { data } = await graphql('{ articles(orderBy: "title", limit: 1, offset: 1) { items { title } } }');

    expect(data.articles.items).toEqual([{ title: 'bbb' }]);
  });

  it('refuses what the core refuses', async () => {
    const answer = await graphql('{ articles(orderBy: "nope") { items { title } } }');

    expect(answer.errors?.length).toBeGreaterThan(0);
  });
});
