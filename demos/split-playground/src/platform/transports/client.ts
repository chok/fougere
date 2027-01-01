import { Transports } from '@fougere/core';
import { createHttpTransport } from '@fougere/transport-http/client';

/** The channel a client opened to the server itself, through which the server calls it back. */
export type Channel = (
  url: string,
  body: string,
  signal: AbortSignal | null,
) => Promise<{ status: number; body: string }>;

/** `client://<app>`: a process no one can reach, which opens the connection and answers through it. */
export function registerClient(channel: Channel, timeoutMs: number): void {
  Transports.register('client', {
    open: (address) =>
      createHttpTransport(address.href, {
        timeoutMs,
        fetch: async (url, init) => {
          const { status, body } = await channel(
            url,
            init.body as string,
            init.signal ?? null,
          );

          return new Response(body, { status });
        },
      }),
  });
}
