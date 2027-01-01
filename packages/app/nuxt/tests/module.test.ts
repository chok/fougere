import { afterEach, describe, expect, it, vi } from 'vitest';
import { NuxtFixture } from './NuxtFixture.js';

const PAGE = `{ name: 'hello', mount: { path: () => '/login', answer: async (app, request) => new Response('from ' + new URL(request.url).pathname) } }`;
const CALL = {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'post.count', params: {} }),
};

let fixture: NuxtFixture | undefined;
afterEach(async () => {
  await fixture?.remove();
  fixture = undefined;
});

async function served(
  files: Record<string, string>,
  options: Record<string, unknown> = {},
): Promise<string> {
  fixture = await NuxtFixture.load(files, options);

  return fixture.listen();
}

describe('what an extension answers under a path of its own', () => {
  it('is answered when `platform:` lists the extension, with no module key in `fronds:`', async () => {
    const url = await served({
      'fougere.config.ts': `export default { platform: [${PAGE}] };`,
    });

    expect(await (await fetch(`${url}/login/get-session`)).text()).toBe(
      'from /login/get-session',
    );
  });

  it('is answered under /auth as under any other path', async () => {
    const url = await served({
      'fougere.config.ts': `export default { platform: [${PAGE.replace('/login', '/auth')}] };`,
    });

    expect(await (await fetch(`${url}/auth/get-session`)).text()).toBe(
      'from /auth/get-session',
    );
  });

  it('leaves the body of a request it does not answer to the handler that does', async () => {
    const url = await served({
      'fougere.config.ts': `import '@fougere/adapter-rest'; export default { protocols: { rest: {} }, fronds: { './page.ts': {} } };`,
      'page.ts': `import { frond } from '@fougere/core'; export default () => frond('page', { extensions: [${PAGE}] });`,
      'fronds/blog/handlers/PostHandler.ts': `export default class PostHandler { async echo(input: { text: string }): Promise<string> { await 0; return input.text; } }`,
    });
    const answer = await fetch(`${url}/api/blog/posts/echo`, {
      ...CALL,
      body: '{"text":"kept"}',
      signal: AbortSignal.timeout(4000),
    });

    expect(await answer.text()).toContain('kept');
  });
});

describe('what `nuxt dev` starts again for', () => {
  it('is the config file, a frond, and a frond written since', async () => {
    fixture = await NuxtFixture.load({
      'fougere.config.ts': 'export default {};',
      'apps/web/app/app.vue': '<template><p /></template>',
    });

    expect(await fixture.restartsFor('fougere.config.ts')).toBe(true);
    expect(await fixture.restartsFor('fronds/blog/handlers/PostHandler.ts')).toBe(true);
    expect(await fixture.restartsFor('fronds/notes/handlers/NoteHandler.ts')).toBe(true);
    expect(await fixture.restartsFor('README.md')).toBe(false);
  });
});

describe('a protocol the config names and nothing provides', () => {
  it('stops Nuxt as it loads, naming the line and the file', async () => {
    const loading = NuxtFixture.load({
      'fougere.config.ts': 'export default { protocols: { grapql: {} } };',
    });

    await expect(loading).rejects.toThrow(
      /protocols\.grapql\n +Unknown protocol 'grapql'[\s\S]*fougere\.config\.ts/,
    );
  });
});

describe('the boot the module writes', () => {
  it('serves the fronds of the project, with what nuxt.config says over the config file', async () => {
    const url = await served(
      { 'fougere.config.ts': 'export default { maxBodyBytes: 10 };' },
      { maxBodyBytes: 4096 },
    );
    const answer = await (await fetch(`${url}/_fougere/call`, CALL)).json();

    expect(answer).toMatchObject({ result: 3 });
  });

  it('hands the config over as its file writes it, a class included', async () => {
    const url = await served({
      'fougere.config.ts': `import { frond } from '@fougere/core';
        class CartHandler { async size() { return 7; } }
        export default { fronds: { shop: frond('shop', { handlers: [{ ctor: CartHandler, name: 'cart', operations: { size: {} } }] }) } };`,
    });
    const answer = await (
      await fetch(`${url}/_fougere/call`, {
        ...CALL,
        body: CALL.body.replace('post.count', 'cart.size'),
      })
    ).json();

    expect(answer).toMatchObject({ result: 7 });
  });

  it('imports the package a frond extends, which nothing resolves once built', async () => {
    fixture = await NuxtFixture.load({
      'fougere.config.ts': `export default { fronds: { admin: { extends: '@fougere/admin' } } };`,
    });
    const boot = fixture.nuxt.options.build.templates.find(
      ({ filename }) => filename === 'fougere-boot.ts',
    )!;

    expect(await boot.getContents!({} as never)).toContain('from "@fougere/admin"');
  });

  it('names the source that does not open, and says so to the caller', async () => {
    const url = await served({
      'fougere.config.ts': `import { Sources } from '@fougere/core';
        import { Format } from '@fougere/schema';
        if (!Sources.find('broken')) Sources.register('broken', { format: Format.object('source/broken').key('type', Format.tokens(['broken'])).closed(), open: () => { throw new Error('no such directory'); } });
        export default { sources: { main: { type: 'broken' } } };`,
    });
    const said = await (await fetch(`${url}/_fougere/call`, CALL)).text();

    expect(said).toContain('source-unopened');
    expect(said).toContain('sources.main');
    expect(said).toContain('no such directory');
  });

  it('releases the app when the server closes', async () => {
    const down = vi.fn();
    vi.stubGlobal('released', down);
    const url = await served({
      'fougere.config.ts': `export default { platform: [{ name: 'witness', down: () => globalThis.released() }] };`,
    });
    await fetch(`${url}/_fougere/call`, CALL);
    await fixture!.closeServer();
    vi.unstubAllGlobals();

    expect(down).toHaveBeenCalledOnce();
  });
});
