import { Invocation } from '../../wire/Invocation.js';
import { RPC_ADDRESS } from '../../wire/RpcAnswer.js';
import type { Transport } from '../../wire/Transport.js';
import type { Peer } from './Peer.js';

/** The process at the other end of a transport, asked the readings core serves everywhere. */
export class RemotePeer implements Peer {
  private readonly naming = new Map<string, Promise<boolean>>();

  constructor(private readonly transport: () => Transport | Promise<Transport>) {}

  async missing(entity: string, keys: readonly unknown[]): Promise<readonly unknown[]> {
    const { missing } = await this.ask<{ missing: readonly unknown[] }>('holds', {
      entity,
      keys,
    });

    return missing;
  }

  /** Asked once, since what an entity declares does not change while its process runs. */
  names(entity: string): Promise<boolean> {
    const known = this.naming.get(entity);
    if (known) return known;

    const asked = this.ask<readonly unknown[]>('dependents', { entity }).then(
      (dependents) => dependents.length > 0,
    );
    this.naming.set(entity, asked);
    asked.catch(() => this.naming.delete(entity));

    return asked;
  }

  async release(entity: string, key: unknown, visited: readonly string[]): Promise<void> {
    await this.ask('release', { entity, key, visited });
  }

  async refuses(
    entity: string,
    key: unknown,
    visited: readonly string[],
  ): Promise<readonly string[]> {
    const { leaving } = await this.ask<{ leaving: readonly string[] }>('refuses', {
      entity,
      key,
      visited,
    });

    return leaving;
  }

  async forget(targets: readonly string[]): Promise<void> {
    await this.ask('forget', { targets });
  }

  private async ask<R>(op: string, params: Record<string, unknown>): Promise<R> {
    const transport = await this.transport();

    return (await transport(
      { address: RPC_ADDRESS, op },
      { ...Invocation.empty, params },
    )) as R;
  }
}
