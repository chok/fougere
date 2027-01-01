import { createAppRunner, BodyLimit, type App, type FrondCall } from '@fougere/core';
import { HttpExchange, PageDoor } from '@fougere/transport-http/receive';
import { CALL_PATH } from '@fougere/transport-http/client';
import { PageRefusal } from './PageRefusal.js';

/** A call a page sends, on the one route it knows: `/_fougere/call`, or the one of a page that brings its own. */
export class PageEnvelope {
  private readonly path: string;

  constructor(
    private readonly request: Request,
    private readonly endpoint: string = CALL_PATH,
  ) {
    this.path = new URL(request.url).pathname;
  }

  isAddressed(): boolean {
    return this.path === this.endpoint || this.path.startsWith(`${this.endpoint}/`);
  }

  isPosted(): boolean {
    return this.request.method.toUpperCase() === 'POST' && this.isAddressed();
  }

  /** The audience the path names after `/_fougere/call`. Ex: `public`. */
  get surface(): string | undefined {
    return this.path.slice(this.endpoint.length + 1).replace(/\/$/, '') || undefined;
  }

  /** `admit` is asked before each call, and throws to refuse it. */
  async answer(
    app: App,
    stateOf: () => Promise<Record<string, unknown>>,
    admit?: (call: FrondCall) => Promise<void>,
  ): Promise<Response> {
    const { surface } = this;
    const state = await stateOf().catch((failure: unknown) => new PageRefusal(failure));
    if (state instanceof PageRefusal) return state.answer(this.request);

    const headers = new Headers();
    const run = createAppRunner(app, surface);
    const door = new PageDoor(
      async (call, invocation) => {
        await admit?.(call);

        return run(call, invocation);
      },
      {
        state,
        carrier: { request: this.request.headers, response: headers },
        listens: (address, op) => app.listens(address, op, surface),
      },
    );

    return new HttpExchange(BodyLimit.bytes, (message) =>
      app.answer(door, message),
    ).respond(this.request, headers);
  }
}
