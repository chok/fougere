import { beforeEach, describe, expect, it } from 'vitest';
import { ref } from 'vue';
import type { AnyHandler, FacadeName } from '@fougere/app/client';
import { ConflictError, NotFoundError } from '@fougere/core/contract';
import { useQuery } from '../src/runtime/composables/useFougereData.js';
import { page } from './runtime/imports.js';

const posts: FacadeName<AnyHandler, 'post'> = { address: 'post' };
const search = (title: unknown) => ({ query: { where: { title } } });

describe('useQuery', () => {
  beforeEach(() => {
    page.kept.clear();
    page.status = 200;
    page.answers = {
      'post.list': (sent: { query: { where: { title: string } } }) => [
        { title: sent.query.where.title },
      ],
    };
  });

  it('keeps the rows of each search apart, two that began alike included', async () => {
    const [first, second] = [ref('moss'), ref('moss')];
    const top = await useQuery(posts, 'list', () => search(first.value));
    const bottom = await useQuery(posts, 'list', () => search(second.value));
    first.value = 'oak';
    await top.refresh();

    expect(top.items.value).toEqual([{ title: 'oak' }]);
    expect(bottom.items.value).toEqual([{ title: 'moss' }]);
  });

  it('is read without `await`, the rows following', async () => {
    const { items, loading } = useQuery(posts, 'list', search('oak'));
    expect([items.value, loading.value]).toEqual([[], true]);
    await new Promise((resolve) => setTimeout(resolve, 5));

    expect([items.value, loading.value]).toEqual([[{ title: 'oak' }], false]);
  });

  it('answers the refusal the app wrote, and makes a row nobody finds a 404', async () => {
    page.answers = {
      'post.find': new NotFoundError("Post 'nope' not found", { trackingId: 'e042' }),
    };
    const { error, data } = await useQuery(posts, 'find');

    expect(error.value).toBeInstanceOf(NotFoundError);
    expect(error.value).toMatchObject({
      code: 'NOT_FOUND',
      message: "Post 'nope' not found",
      trackingId: 'e042',
      statusCode: 404,
    });
    expect(data.value).toBeNull();
    expect(page.status).toBe(404);
  });

  it('leaves the status of the page alone for any other refusal', async () => {
    page.answers = { 'post.list': new ConflictError('busy') };
    const { error } = await useQuery(posts, 'list');

    expect(error.value).toMatchObject({ code: 'CONFLICT', statusCode: 409 });
    expect(page.status).toBe(200);
  });
});
