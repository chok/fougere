import { beforeEach, describe, expect, it } from 'vitest';
import session from '../src/runtime/plugins/session.server.js';
import { page } from './runtime/imports.js';

const render = () => (session as unknown as () => Promise<void>)();

describe('the session a page ships with', () => {
  beforeEach(() => page.calls.splice(0));

  it('asks nothing of the app when nobody is signed in', async () => {
    page.user = undefined;
    await render();

    expect(page.calls).toEqual([]);
    expect(page.state.get('fougere:session')).toEqual({ user: null });
  });

  it('is what `session.get` answers of the one who is, not what the request holds', async () => {
    page.user = { id: 'u1', secret: 'hidden' };
    page.answers = {
      'session.get': { user: { id: 'u1' } },
      'rpc.discover': { fronds: [] },
    };
    await render();

    expect(page.state.get('fougere:session')).toEqual({ user: { id: 'u1' } });
  });
});
