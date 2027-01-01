import type { App, Mount } from '@fougere/core';

/** What the extensions of an app answer, each under a path of its own. */
export class Mounts {
  constructor(private readonly app: App) {}

  /** Whether one of them stands at this path, for a host that hands a request over only then. */
  has(pathname: string): boolean {
    return this.at(pathname).length > 0;
  }

  /** `undefined` when the request is under none of them, or when they leave it to the others. */
  async answer(
    request: Request,
    state: () => Promise<Record<string, unknown>>,
  ): Promise<Response | undefined> {
    for (const mount of this.at(new URL(request.url).pathname)) {
      const response = await mount.answer(this.app, request, state);
      if (response) return response;
    }

    return undefined;
  }

  private at(pathname: string): Mount[] {
    return this.app.mounts.filter((mount) => {
      const path = mount.path(this.app);

      return pathname === path || pathname.startsWith(`${path}/`);
    });
  }
}
