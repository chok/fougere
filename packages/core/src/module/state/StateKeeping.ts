import { crypto } from '#crypto';
import type { Logger } from '../../builtin/Logger.js';
import { b64url } from '../../crypto/encoding.js';
import { ambient } from '../../slots.js';
import type { DoorRequest } from '../../wire/DoorRequest.js';
import { KeptState } from './KeptState.js';
import { Seal } from './Seal.js';
import type { StorageFor } from './StateKeeper.js';
import type { DeclaredState } from './States.js';

/** What this app keeps its callers' state with: the names `state:` declares, their seal, and where a keeper's rows are. */
export class StateKeeping {
  private constructor(
    readonly declared: readonly DeclaredState[],
    readonly seal: Seal,
    readonly storageFor: StorageFor,
  ) {}

  /** `undefined` when `state:` declares nothing. */
  static async open(declared: readonly DeclaredState[], storageFor: StorageFor, log: Logger): Promise<StateKeeping | undefined> {
    if (declared.length === 0) return undefined;

    if (ambient.degraded) {
      log.warn('This runtime has no async context, so state.set is refused. On a Worker, add "nodejs_compat" to compatibility_flags.');
    }

    return new StateKeeping(declared, await Seal.under(StateKeeping.secret(log), crypto.macOf), storageFor);
  }

  /** What one request keeps, `carrier` being where its door reads and writes it. */
  keptBy(request: DoorRequest, carrier: unknown, carriedOver: string | undefined): KeptState {
    return new KeptState(this, request, carrier, carriedOver);
  }

  private static secret(log: Logger): string {
    const declared = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.FOUGERE_STATE_KEY;
    if (declared) return declared;

    log.warn(
      'No FOUGERE_STATE_KEY, so what callers keep is signed with a key that dies with this process: a restart, '
        + 'or a second replica, reads every kept value as absent. Set FOUGERE_STATE_KEY.',
    );

    return b64url(globalThis.crypto.getRandomValues(new Uint8Array(32)));
  }
}
