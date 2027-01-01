import { BadRequestError } from '@fougere/error';
import type { App } from '../../boot/App.js';
import type { Storage } from '../../storage/Storage.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';
import type { Relations } from './Relations.js';
import { Release } from './Release.js';

/** The questions a release travels on, served in every process — what a `RemotePeer` asks. */
export class RelationReadings {
  constructor(
    private readonly relations: Relations,
    private readonly storageFor: (entity: string) => Storage | undefined,
  ) {}

  serve(app: Pick<App, 'serveRpc'>): void {
    app.serveRpc('holds', ({ params }) =>
      this.holds(String(params.entity), (params.keys ?? []) as readonly unknown[]),
    );
    app.serveRpc('dependents', ({ params }) =>
      this.relations.namersOf(String(params.entity)),
    );
    app.serveRpc('refuses', async (invocation) => ({
      leaving: await this.releaseOf(invocation).refuse(),
    }));
    app.serveRpc('forget', async ({ params }) => {
      await this.relations.forget((params.targets ?? []) as readonly string[]);

      return { forgotten: true };
    });
    app.serveRpc('release', async (invocation) => {
      await this.releaseOf(invocation).run();

      return { released: true };
    });
  }

  private async holds(
    entity: string,
    keys: readonly unknown[],
  ): Promise<{ missing: unknown[] }> {
    const rows = this.storageFor(entity);
    if (!rows) {
      throw new BadRequestError(
        `No ${entity} rows are held here, so none can be said missing. Ask the process serving ${entity}.`,
      );
    }
    const found = await rows.findByKeys(keys.map(String));

    return { missing: keys.filter((key) => !found.has(String(key))) };
  }

  private releaseOf({ params }: Pick<InvocationContext, 'params'>): Release {
    return new Release(
      this.relations,
      String(params.entity),
      params.key,
      (params.visited ?? []) as readonly string[],
    );
  }
}
