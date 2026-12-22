import type { Storage } from '../../storage/Storage.js';
import { ErrorCode } from '../../wire/ErrorCode.js';
import { FougereError } from '../../wire/FougereError.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';
import type { RpcAnswer } from '../../wire/RpcAnswer.js';
import type { Relations } from './Relations.js';
import { Release } from './Release.js';

/** The questions a release travels on, served in every process — what a `RemotePeer` asks. */
export class RelationReadings {
  constructor(
    private readonly relations: Relations,
    private readonly storageFor: (entity: string) => Storage | undefined,
  ) {}

  serve(serveRpc: (operation: string, answer: RpcAnswer) => void): void {
    serveRpc('holds', ({ params }) => this.holds(String(params.entity), (params.keys ?? []) as readonly unknown[]));
    serveRpc('dependents', ({ params }) => this.relations.dependentsOf(String(params.entity)));
    serveRpc('refuses', async (invocation) => ({ leaving: await this.releaseOf(invocation).refuse() }));
    serveRpc('forget', async ({ params }) => {
      await this.relations.forget((params.targets ?? []) as readonly string[]);

      return { forgotten: true };
    });
    serveRpc('release', async (invocation) => {
      await this.releaseOf(invocation).run();

      return { released: true };
    });
  }

  private async holds(entity: string, keys: readonly unknown[]): Promise<{ missing: unknown[] }> {
    const rows = this.storageFor(entity);
    if (!rows) {
      throw new FougereError({
        code: ErrorCode.BAD_REQUEST,
        message: `No ${entity} rows are held here, so none can be said missing. Ask the process serving ${entity}.`,
      });
    }
    const found = await rows.findByKeys(keys.map(String));

    return { missing: keys.filter((key) => !found.has(String(key))) };
  }

  private releaseOf({ params }: Pick<InvocationContext, 'params'>): Release {
    return new Release(this.relations, String(params.entity), params.key, (params.visited ?? []) as readonly string[]);
  }
}
