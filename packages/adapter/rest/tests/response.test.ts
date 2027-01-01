/** A result as the Web response it is sent as. */
import { describe, expect, it } from 'vitest';
import { responseOf } from '@fougere/http';

describe('an answer with nothing to say', () => {
  it.each([204, 205, 304])('has no body at %i, and keeps its headers', async (status) => {
    const response = responseOf({ status, data: undefined, headers: { etag: '"v1"' } });

    expect([response.status, response.body, response.headers.get('etag')]).toEqual([
      status,
      null,
      '"v1"',
    ]);
  });

  it('is `null` where a body is expected', async () => {
    expect(await responseOf({ status: 202, data: undefined }).json()).toBeNull();
  });
});
