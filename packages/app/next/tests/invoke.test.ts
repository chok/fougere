/** Who a server page calls as. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { configureFougere } from '@fougere/app';
import { AUTH, frond, type AuthRuntime } from '@fougere/core';
import { invoke } from '../src/invoke.js';
import { PageRequest } from '../src/PageRequest.js';

class GreetHandler {
  async read(): Promise<string> {
    return 'hello';
  }
}
const greeting = { address: 'greet', op: 'read' };

const serving = (getSession: () => Promise<unknown>) =>
  configureFougere({
    config: {},
    fronds: [
      frond('blog', {
        handlers: [
          {
            ctor: GreetHandler,
            deps: [],
            operations: { read: { params: {}, output: 'string' } },
          },
        ],
      }),
    ],
    extensions: [
      {
        name: 'auth',
        up: (app) => {
          app.container.registerValue(AUTH, {
            api: { getSession },
          } as unknown as AuthRuntime);
        },
      },
    ],
  });

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a call from a server page', () => {
  it("is nobody's where no page is asked for", async () => {
    serving(() => Promise.reject(new Error('never read')));

    await expect(invoke<string>(greeting)).resolves.toBe('hello');
  });

  it("is refused as an outage when nothing can read who asked, and is not nobody's", async () => {
    vi.spyOn(PageRequest, 'headers').mockResolvedValue(
      new Headers({ cookie: 'better-auth.session_token=x' }),
    );
    serving(() => Promise.reject(new Error('the database is down')));

    await expect(invoke<string>(greeting)).rejects.toMatchObject({
      code: 'SERVICE_UNAVAILABLE',
    });
  });
});
