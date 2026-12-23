/** What an extension answers under a path of its own: every host asks it, after the doors of the app. */
import { createContainer } from '@fougere/container';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp, type App, type Extension } from '@fougere/core';
import { answer, mounted } from '../src/answer.js';

const shelf: Extension = {
  name: 'shelf',
  mount: {
    path: () => '/shelf',
    answer: async (_app, request, state) => {
      const { pathname } = new URL(request.url);

      return pathname === '/shelf/gone' ? undefined : Response.json({ pathname, user: (await state()).user });
    },
  },
};

let app: App;
afterEach(() => app.dispose());
const asked = async (path: string) => (await answer(app, new Request(`http://localhost${path}`), { state: { user: 'ada' } }))?.json();

describe('a mount', () => {
  it('answers its path and what is under it, told who asks', async () => {
    app = await createApp({ fronds: [], createContainer, extensions: [shelf] });

    expect(await asked('/shelf')).toEqual({ pathname: '/shelf', user: 'ada' });
    expect(await asked('/shelf/a/b')).toEqual({ pathname: '/shelf/a/b', user: 'ada' });
  });

  it('leaves the rest to the host', async () => {
    app = await createApp({ fronds: [], createContainer, extensions: [shelf] });

    expect(await asked('/shelves')).toBeUndefined();
    expect(await asked('/shelf/gone')).toBeUndefined();
    expect(await mounted(app, new Request('http://localhost/'))).toBeUndefined();
  });
});
