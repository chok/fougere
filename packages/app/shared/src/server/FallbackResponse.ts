import { answerAt, Protocols, ServiceUnavailableError, type App, type BootError } from '@fougere/core';
import { PageDoor } from '@fougere/transport-http/receive';
import { PageEnvelope } from './PageEnvelope.js';

/** What a caller is told when no door of the app takes its request. */
export class FallbackResponse {
  private readonly path: string;

  constructor(private readonly request: Request) {
    this.path = new URL(request.url).pathname;
  }

  /** The app refused to start: the reasons are for the terminal, and for the caller outside production. */
  async refusedBoot(refusal: BootError): Promise<Response> {
    console.error(refusal.message);
    const message = process.env.NODE_ENV === 'production' ? 'The app refused to start.' : refusal.message;
    if (!new PageEnvelope(this.request).isAddressed()) return Response.json({ message }, { status: 503 });

    const door = new PageDoor(async () => { throw new ServiceUnavailableError(message); }, { state: {} });

    return Response.json(await answerAt(door, await this.request.json().catch(() => ({}))));
  }

  notFound(app: App): Response {
    const mounts = this.mountsOf(app);
    const isUnderOne = this.path.startsWith('/_fougere/')
      || mounts.some(({ path }) => this.path === path || this.path.startsWith(`${path}/`));
    const message = isUnderOne ? `No route for ${this.request.method.toUpperCase()} ${this.path}` : this.misplaced(mounts);

    return Response.json({ message }, { status: 404 });
  }

  private misplaced(mounts: readonly { name: string; path: string }[]): string {
    const served = mounts.map(({ name, path }) => `${name} under ${path}`).join(', ') || 'no protocol';

    return `${this.path} is under no protocol this app serves (${served}). Move the route file that hands it here, `
      + 'or change where the protocol is mounted in protocols:.';
  }

  private mountsOf(app: App): { name: string; path: string }[] {
    const mounts = app.mounts.map((mount) => ({ name: 'a page', path: mount.path(app) }));
    const protocols = Object.entries(app.protocols).flatMap(([name, options]) => {
      const path = Protocols.resolve(name).mountedAt?.(options);

      return path === undefined ? [] : [{ name, path }];
    });

    return [...protocols, ...mounts];
  }
}
