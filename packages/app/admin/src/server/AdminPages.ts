import { answerCall } from '@fougere/app/answer';
import {
  AUTH,
  createLocalRunner,
  Invocation,
  type App,
  type AuthRuntime,
  type Mount,
} from '@fougere/core';

/** The panel this package was built with, served under the name the project gives its admin frond. */
export class AdminPages implements Mount<App> {
  private static readonly TYPES: Record<string, string> = {
    js: 'text/javascript; charset=utf-8',
    css: 'text/css; charset=utf-8',
    svg: 'image/svg+xml',
  };

  constructor(private readonly frond: string) {}

  /** Ex: `fronds: { backoffice: { extends: '@fougere/admin' } }` is `/backoffice`. */
  path(app: App): string {
    return `/${app.fronds.find((frond) => frond.extends === this.frond)?.name ?? 'admin'}`;
  }

  async answer(
    app: App,
    request: Request,
    state: () => Promise<Record<string, unknown>>,
  ): Promise<Response | undefined> {
    const path = this.path(app);
    if (request.method === 'POST') return this.call(app, request, `${path}/call`, state);
    if (request.method !== 'GET' && request.method !== 'HEAD') return undefined;

    const file = new URL(request.url).pathname.slice(path.length + 1);
    if (file !== '') return this.asset(file);

    const { html } = await import('./panelFiles.js');
    const page = html
      .replaceAll('"./', `"${path}/`)
      .replace(
        '<html',
        `<html${app.container.has(AUTH) ? ` data-auth="${app.container.resolve<AuthRuntime>(AUTH).basePath}"` : ''}`,
      );

    return new Response(page, {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-cache',
      },
    });
  }

  /** A call the panel makes: who may not enter may not call either, whatever the operation. */
  private call(
    app: App,
    request: Request,
    endpoint: string,
    state: () => Promise<Record<string, unknown>>,
  ): Promise<Response | undefined> {
    const enter = createLocalRunner(app);

    return answerCall(app, request, {
      endpoint,
      state,
      admit: async () => {
        await enter(
          { address: 'admin', op: 'open' },
          { ...Invocation.empty, state: await state() },
        );
      },
    });
  }

  /** A file of the build, by the name its content gave it, so a browser keeps it for good. Compressing it is the host's. */
  private async asset(file: string): Promise<Response | undefined> {
    const { assets } = await import('./panelFiles.js');
    if (!Object.hasOwn(assets, file)) return undefined;

    const compressed = new Blob([
      Uint8Array.from(atob(assets[file]!), (character) => character.charCodeAt(0)),
    ]);

    return new Response(
      compressed.stream().pipeThrough(new DecompressionStream('gzip')),
      {
        headers: {
          'content-type':
            AdminPages.TYPES[file.split('.').at(-1)!] ?? 'application/octet-stream',
          'cache-control': 'public, max-age=31536000, immutable',
        },
      },
    );
  }
}
