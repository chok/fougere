import type { CallIdentity, Transport, TransportType } from '@fougere/core';
import { createHttpTransport } from './client.js';

type Bindings = Record<
  string,
  { fetch?: (request: Request) => Promise<Response> } | undefined
>;

/**
 * The same envelope, carried by a Worker's service binding.
 * Ex: `binding://CATALOG`.
 */
export class WorkerBindings implements TransportType {
  constructor(
    private readonly environment: () => Promise<Bindings> = WorkerBindings.ofWorker,
  ) {}

  open({ host: name }: URL, { sign }: CallIdentity): Transport {
    return createHttpTransport(`https://${name}`, {
      sign,
      fetch: async (input, init) => {
        const service = (await this.environment())[name];
        if (!service?.fetch)
          throw new Error(
            `This Worker has no service binding named '${name}'. Add it to wrangler.toml.`,
          );

        return service.fetch(new Request(input, init));
      },
    });
  }

  private static async ofWorker(): Promise<Bindings> {
    const workers = 'cloudflare:workers';
    const { env } = (await import(workers).catch(() => {
      throw new Error(
        'binding:// needs cloudflare:workers, and this is not a Cloudflare Worker.',
      );
    })) as { env: Bindings };

    return env;
  }
}
