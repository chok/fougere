import { Invocation } from '../../wire/Invocation.js';
import { RPC_ADDRESS } from '../../wire/RpcAnswer.js';
import type { Transport } from '../../wire/Transport.js';
import type { Peer } from './Peer.js';

/** The process at the other end of a transport, asked the readings core serves everywhere. */
export class RemotePeer implements Peer {
  constructor(private readonly transport: () => Transport | Promise<Transport>) {}

  async missing(entity: string, keys: readonly unknown[]): Promise<readonly unknown[]> {
    const { missing } = await this.ask<{ missing: readonly unknown[] }>('holds', { entity, keys });

    return missing;
  }

  dependents(entity: string): Promise<unknown> {
    return this.ask('dependents', { entity });
  }

  async release(entity: string, key: unknown, visited: readonly string[]): Promise<void> {
    await this.ask('release', { entity, key, visited });
  }

  async refuses(entity: string, key: unknown, visited: readonly string[]): Promise<readonly string[]> {
    const { leaving } = await this.ask<{ leaving: readonly string[] }>('refuses', { entity, key, visited });

    return leaving;
  }

  async forget(targets: readonly string[]): Promise<void> {
    await this.ask('forget', { targets });
  }

  private async ask<R>(op: string, params: Record<string, unknown>): Promise<R> {
    const transport = await this.transport();

    return await transport({ address: RPC_ADDRESS, op }, { ...Invocation.empty, params }) as R;
  }
}
