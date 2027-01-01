import type { IncomingMessage, ServerResponse } from 'node:http';
import { NodeRequest, sendNodeResponse } from 'srvx/node';

/** What the app answers in front of Vite's development server, which keeps every request that is not the app's. */
export class DevDoors {
  private static readonly CALLS = '/_fougere/';

  /** Vite's own modules. */
  private static readonly INTERNAL = '/@';

  /** `isAlone` when Vite serves the pages: a framework on Vite has routes of its own, and mounts REST where one of them sits. */
  constructor(private readonly isAlone: boolean) {}

  handle(request: IncomingMessage, response: ServerResponse, next: () => void): void {
    if (request.url?.startsWith(DevDoors.INTERNAL)) return next();

    void this.answer(new NodeRequest({ req: request, res: response })).then(
      (answer) => (answer ? sendNodeResponse(response, answer) : next()),
      (failure: Error) => sendNodeResponse(response, DevDoors.failed(failure)),
    );
  }

  private async answer(request: Request): Promise<Response | undefined> {
    const web = await import('@fougere/app/web');
    if (new URL(request.url).pathname.startsWith(DevDoors.CALLS))
      return web.fougere(request);

    return this.isAlone ? web.answered(request) : web.mountedPage(request);
  }

  private static failed({ message }: Error): Response {
    return Response.json({ code: 'INTERNAL_ERROR', message }, { status: 500 });
  }
}
