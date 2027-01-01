import { crypto } from '#crypto';
import { b64url, bytesOf, textOf, unb64url } from '../crypto/encoding.js';
import type { PublicJwk } from '../crypto/PublicJwk.js';
import type { Signer } from '../crypto/Signer.js';
import type { Verifier } from '../crypto/Verifier.js';
import type { SignedCall } from '../wire/SignedCall.js';
import { SignedToken } from './SignedToken.js';
import type { FrondIdentity } from './FrondIdentity.js';
import type { VerifiedCall } from './VerifiedCall.js';

/** A call signed by the process that sends it, with the grant that says who that process is. */
export class CallEnvelope {
  private static readonly TTL_MS = 60_000;

  constructor(private readonly call: SignedCall) {}

  static async sign(identity: FrondIdentity, call: SignedCall): Promise<string> {
    return new CallEnvelope(call).seal(
      await crypto.signerOf(identity.privateKey),
      identity.grant,
    );
  }

  /** Establishes the caller, or throws. */
  static async verify(
    token: string,
    rootPublicKey: string,
    presented: SignedCall,
  ): Promise<VerifiedCall> {
    return new CallEnvelope(presented).open(
      token,
      await crypto.verifierOf(rootPublicKey),
    );
  }

  async seal(signer: Signer, grant: string): Promise<string> {
    const now = Date.now();

    return SignedToken.sign(
      { alg: 'EdDSA', typ: 'fougere-call', grant },
      {
        iss: this.granteeOf(grant),
        state: this.call.state ?? {},
        bound: await this.bound(),
        iat: now,
        exp: now + CallEnvelope.TTL_MS,
      },
      signer,
    );
  }

  /** Establishes who sent this call from the token that came with it, or throws. */
  async open(token: string, root: Verifier): Promise<VerifiedCall> {
    const envelope = SignedToken.parse(token, 'envelope');
    const { grant } = envelope.header;
    if (typeof grant !== 'string') throw new Error('Envelope carries no grant');

    const { sub, jwk } = await SignedToken.parse(grant, 'grant').verified(root);
    if (typeof sub !== 'string' || typeof jwk !== 'object' || jwk === null)
      throw new Error('Grant names no frond');

    const { iss, bound, state } = await envelope.verified(
      await crypto.verifierOf(jwk as PublicJwk),
    );
    if (iss !== sub)
      throw new Error(`Envelope signed by '${sub}' claims to be '${String(iss)}'`);
    if (JSON.stringify(bound) !== JSON.stringify(await this.bound())) {
      throw new Error(
        `Envelope was signed for a different call than ${this.call.address}.${this.call.op}`,
      );
    }

    return { caller: sub, state: (state as Record<string, unknown>) ?? {} };
  }

  private granteeOf(grant: string): string {
    const claims = grant.split('.')[1];
    if (!claims)
      throw new Error(
        'Malformed grant: FOUGERE_GRANT is not what `fougere grant` printed. Print it again and set it whole.',
      );

    return (JSON.parse(textOf(unb64url(claims))) as { sub: string }).sub;
  }

  /** What the signature binds, so an envelope is worth one call and no other. */
  private async bound() {
    const { address, op, params = {}, query = {}, input, args, runAt } = this.call;

    return {
      address,
      op,
      params,
      query,
      input: await this.digest(input),
      ...(args === undefined ? {} : { args: await this.digest(args) }),
      ...(runAt === undefined ? {} : { runAt }),
    };
  }

  private async digest(value: unknown): Promise<string> {
    const canonical =
      value === undefined ? { kind: 'undefined' } : { kind: 'value', value };

    return b64url(await crypto.sha256(bytesOf(JSON.stringify(canonical))));
  }
}
