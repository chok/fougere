import { NodeRequest } from 'srvx/node';

export interface ExpressRequest {
  method: string;
  originalUrl?: string;
  url?: string;
  protocol?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
  /** Filled by an auth middleware that ran before us, if any. */
  fougereState?: Record<string, unknown>;
  user?: unknown;
}

/** A request as Express hands it, its body read already when a parser ran before. */
export class ExpressCall {
  constructor(
    private readonly received: ExpressRequest,
    private readonly response: unknown,
  ) {}

  /** What an auth middleware of the host resolved; without one, the app reads the cookie itself. */
  get state(): Record<string, unknown> | undefined {
    const { fougereState, user } = this.received;

    return fougereState ?? (user ? { user } : undefined);
  }

  get request(): Request {
    return this.isParsed()
      ? this.withParsedBody()
      : new NodeRequest({ req: this.received as never, res: this.response as never });
  }

  private isParsed(): boolean {
    return (
      this.received.body !== undefined &&
      !['GET', 'HEAD'].includes(this.received.method.toUpperCase())
    );
  }

  private withParsedBody(): Request {
    const { method, protocol = 'http', originalUrl, url, body } = this.received;
    const { headers } = this;

    return new Request(
      `${protocol}://${headers.get('host') ?? 'localhost'}${originalUrl ?? url}`,
      {
        method: method.toUpperCase(),
        headers,
        body: JSON.stringify(body),
      },
    );
  }

  private get headers(): Headers {
    const headers = new Headers();
    for (const [name, value] of Object.entries(this.received.headers)) {
      if (value !== undefined)
        headers.set(name, Array.isArray(value) ? value.join(', ') : value);
    }
    headers.set('content-type', 'application/json');
    headers.delete('content-length');

    return headers;
  }
}
