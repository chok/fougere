import { Runtime } from '../Runtime.js';
import { crypto } from '#crypto';
import { textOf, unb64 } from '../crypto/encoding.js';
import type { SignedCall } from '../wire/SignedCall.js';
import { CallEnvelope } from './CallEnvelope.js';
import type { VerifiedCall } from './VerifiedCall.js';

/** The two halves a boot needs, and the environment they come from. */
export interface CallIdentity {
  /** Signs an outgoing call, whole. */
  sign?: (call: SignedCall) => Promise<string>;
  /** Establishes an incoming caller, against the call that actually arrived; there when a root is trusted, and an unsigned call is then refused. */
  verify?: (identity: string, presented: SignedCall) => Promise<VerifiedCall>;
}

/** What the deployment injected, read once at boot. */
export async function identityFromEnv(
  env: Record<string, string | undefined> = Runtime.env,
): Promise<CallIdentity> {
  const pemOf = (value: string) =>
    value.trimStart().startsWith('-----') ? value : textOf(unb64(value));
  const { FOUGERE_ROOT_KEY, FOUGERE_KEY, FOUGERE_GRANT: grant } = env;
  const signer = FOUGERE_KEY ? await crypto.signerOf(pemOf(FOUGERE_KEY)) : undefined;
  const root = FOUGERE_ROOT_KEY
    ? await crypto.verifierOf(pemOf(FOUGERE_ROOT_KEY))
    : undefined;

  return {
    ...(signer && grant
      ? { sign: (call: SignedCall) => new CallEnvelope(call).seal(signer, grant) }
      : {}),
    ...(root
      ? {
          verify: (token: string, presented: SignedCall) =>
            new CallEnvelope(presented).open(token, root),
        }
      : {}),
  };
}
