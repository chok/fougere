import type { SignedCall } from '@fougere/core/contract';

/** How a receiver knows which process calls it. */
export interface PeerDoorOptions {
  /** Establishes who signed a call, or throws; a call that is not signed is then refused. */
  verify?: (
    identity: string,
    presented: SignedCall,
  ) => Promise<{ caller: string; state: Record<string, unknown> }>;
}
