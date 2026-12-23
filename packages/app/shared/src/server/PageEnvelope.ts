import { BodyReader, createAppRunner, FougereError, maxBodyBytes, type App, type FrondCall } from '@fougere/core';
import { PARSE_ERROR, pageDoor } from '@fougere/transport-http/receive';
import { CALL_ENDPOINT } from '../page/endpoint.js';

/** A call a page sends, on the one route it knows: `/_fougere/call`, or the one of a page that brings its own. */
export class PageEnvelope {
  private readonly path: string;

  constructor(private readonly request: Request, private readonly endpoint: string = CALL_ENDPOINT) {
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
  async answer(app: App, state: Record<string, unknown>, admit?: (call: FrondCall) => Promise<void>): Promise<Response> {
    const { surface } = this;
    const headers = new Headers();
    let body: unknown;
    try {
      body = JSON.parse(await new BodyReader(maxBodyBytes()).textOf(this.request));
    } catch (failure) {
      return PageEnvelope.unreadable(failure);
    }

    const run = createAppRunner(app, surface);
    const door = pageDoor(async (call, invocation) => {
      await admit?.(call);

      return run(call, invocation);
    }, {
      state,
      carrier: { request: this.request.headers, response: headers },
      listens: (address, op) => app.listens(address, op, surface),
    });

    return Response.json(await app.answer(door, body), { headers });
  }

  private static unreadable(failure: unknown): Response {
    if (failure instanceof FougereError) return Response.json({ message: 'Payload too large' }, { status: 413 });

    return Response.json({ jsonrpc: '2.0', id: null, error: { code: PARSE_ERROR, message: 'Parse error' } });
  }
}
