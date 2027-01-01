import { Runtime } from '../../Runtime.js';
import { crypto } from '#crypto';
import type { Findings } from '../../Findings.js';
import { b64url } from '../../crypto/encoding.js';
import { ambient } from '../../slots.js';
import type { DoorRequest } from '../../wire/DoorRequest.js';
import { RequestState } from './RequestState.js';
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
  static async open(
    declared: readonly DeclaredState[],
    storageFor: StorageFor,
    findings: Findings,
  ): Promise<StateKeeping | undefined> {
    if (declared.length === 0) return undefined;

    if (ambient.degraded) {
      findings.push({
        severity: 'warning',
        code: 'async-context-missing',
        subject: 'state',
        message:
          'This runtime has no async context, so state.set is refused. On a Worker, add "nodejs_compat" to compatibility_flags.',
      });
    }

    return new StateKeeping(
      declared,
      await Seal.under(StateKeeping.secret(findings), crypto.macOf),
      storageFor,
    );
  }

  /** What one request keeps, `carrier` being where its door reads and writes it. */
  stateOf(
    request: DoorRequest,
    carrier: unknown,
    carriedOver: string | undefined,
  ): RequestState {
    return new RequestState(this, request, carrier, carriedOver);
  }

  private static secret(findings: Findings): string {
    const declared = Runtime.env.FOUGERE_STATE_KEY;
    if (declared) return declared;

    findings.push({
      severity: 'warning',
      code: 'state-key-missing',
      subject: 'FOUGERE_STATE_KEY',
      message:
        'It is not set, so what callers keep is signed with a key that dies with this process: a restart, ' +
        'or a second replica, reads every kept value as absent. Set it.',
    });

    return b64url(globalThis.crypto.getRandomValues(new Uint8Array(32)));
  }
}
