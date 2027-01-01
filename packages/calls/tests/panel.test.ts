/** The panel's server: who it answers, and what stays under an open tab when the app starts again. */
import { createServer, request as httpRequest } from 'node:http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { App } from '@fougere/core';
import type { PanelSnapshot } from '../src/panel/PanelSource.js';
import { ask, shop } from './app.js';

const printed = vi.spyOn(console, 'log').mockImplementation(() => {});
const apps: App[] = [];
afterEach(async () => {
  for (const app of apps.splice(0)) await app.dispose();
  printed.mockClear();
});

const open = async (panel: boolean | number = true): Promise<App> => {
  const app = await shop({ panel });
  apps.push(app);

  return app;
};
const urls = () =>
  printed.mock.calls
    .flat()
    .join('\n')
    .match(/http:\/\/127\.0\.0\.1:\d+/g) ?? [];

/** A port this test owned and released. */
const free = () =>
  new Promise<number>((given) => {
    const server = createServer().listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      server.close(() => given(port));
    });
  });

const events = async (url: string) => {
  const reader = (await fetch(`${url}/events`)).body!.getReader();
  let text = '';

  return {
    async until(word: string): Promise<string> {
      while (!text.includes(word))
        text += new TextDecoder().decode((await reader.read()).value);
      const read = text;
      text = '';

      return read;
    },
    close: () => reader.cancel(),
  };
};

describe('the panel', () => {
  it('answers the page, and pushes a call as it begins and as it ends', async () => {
    const app = await open();
    const [url] = urls() as [string];
    expect((await fetch(url)).headers.get('content-type')).toContain('text/html');

    const tab = await events(url);
    expect(await tab.until('event: app')).toContain('"fronds":["stock","shop"]');
    const waiting = ask(app, 'wait');
    expect(await tab.until('event: call')).toContain('"status":"running"');
    await waiting;
    expect(await tab.until('"ms":')).toContain('"status":"ok"');
    await tab.close();
  });

  it('stays at its port and keeps its tabs when the app starts again', async () => {
    const port = await free();
    const older = await open(port);
    await ask(older, 'refuse');
    const tab = await events(`http://127.0.0.1:${port}`);
    await tab.until('refuse');

    const newer = await open(port);
    await apps.splice(apps.indexOf(older), 1)[0]!.dispose();
    await tab.until('event: app');
    await ask(newer, 'crash');

    expect(await tab.until('crash')).not.toContain('refuse');
    expect(new Set(urls())).toEqual(new Set([`http://127.0.0.1:${port}`]));
    await tab.close();
  });

  it('takes a free port when another process holds the one it asks', async () => {
    const other = createServer().listen(0, '127.0.0.1');
    await new Promise((ready) => other.once('listening', ready));
    const { port } = other.address() as { port: number };
    await open(port);

    expect(urls()).toHaveLength(1);
    expect(urls()[0]).not.toContain(`:${port}`);
    other.close();
  });

  it('answers this machine by its own names, and no site that points another at it', async () => {
    await open();
    const { port } = new URL(urls()[0]!);
    const statusFor = (host: string) =>
      new Promise<number>((given) => {
        httpRequest(
          { host: '127.0.0.1', port, path: '/shape.json', headers: { host } },
          (response) => {
            response.resume();
            given(response.statusCode!);
          },
        ).end();
      });

    expect(
      await Promise.all(
        [
          `127.0.0.1:${port}`,
          `localhost:${port}`,
          'evil.example',
          `evil.example:${port}`,
        ].map(statusFor),
      ),
    ).toEqual([200, 200, 403, 403]);
  });

  it('opens a tab on what the app serves and did, by the types its author wrote', async () => {
    const app = await open();
    await ask(app, 'refuse');
    const tab = await events(urls()[0]!);
    const { served, calls } = JSON.parse(
      /^data: (.*)$/m.exec(await tab.until('\n\n'))![1]!,
    ) as PanelSnapshot;
    const operations = served.flatMap((frond) => frond.operations);

    expect(calls.map(({ operation }) => operation)).toEqual(['refuse']);
    expect(operations.find(({ name }) => name === 'order.place')).toMatchObject({
      kind: 'command',
      parameters: [{ name: 'title', type: 'string' }],
    });
    expect(operations.find(({ name }) => name === 'mail.send')).toMatchObject({
      listensTo: 'placed',
      routes: [],
    });
    await tab.close();
  });

  it('closes with the last app', async () => {
    await open();
    const [url] = urls() as [string];
    await apps.pop()!.dispose();

    await expect(fetch(url)).rejects.toThrow();
  });
});
