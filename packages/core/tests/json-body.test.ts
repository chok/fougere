import { afterEach, describe, it, expect } from 'vitest';
import { BodyReader, BodyLimit } from '../src/index.js';

const jsonBodyOf = (request: Request) => new BodyReader(BodyLimit.bytes).jsonOf(request);

const post = (body: string, type = 'application/json') =>
  new Request('http://localhost/api/blog/posts', {
    method: 'POST',
    body,
    headers: { 'content-type': type },
  });

afterEach(() => {
  BodyLimit.bytes = 2 * 1024 * 1024;
});

describe('a web door reading a body', () => {
  it('refuses a body that is not JSON with 415', async () => {
    await expect(jsonBodyOf(post('hello', 'text/plain'))).rejects.toMatchObject({
      code: 'UNSUPPORTED_MEDIA_TYPE',
    });
  });

  it('refuses a body over maxBodyBytes with 413, counted when no length is declared', async () => {
    BodyLimit.bytes = 16;

    await expect(
      jsonBodyOf(post(JSON.stringify({ query: '{ posts { id title body } }' }))),
    ).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
  });

  it('reads a body where the runtime hands no Request.body over, and still refuses it past the limit', async () => {
    const withoutStream = (request: Request) =>
      Object.defineProperty(request, 'body', { value: undefined });

    expect(await jsonBodyOf(withoutStream(post('{"title":"Fern"}')))).toEqual({
      title: 'Fern',
    });
    BodyLimit.bytes = 8;
    await expect(
      jsonBodyOf(withoutStream(post('{"title":"Fern"}'))),
    ).rejects.toMatchObject({ code: 'PAYLOAD_TOO_LARGE' });
  });

  it('reads a POST with no body as nothing, and malformed JSON as a 400', async () => {
    expect(
      await jsonBodyOf(new Request('http://localhost/x', { method: 'POST' })),
    ).toBeUndefined();
    await expect(jsonBodyOf(post('{ not json'))).rejects.toMatchObject({
      code: 'BAD_REQUEST',
    });
  });
});
