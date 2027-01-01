import { b64url, bytesOf, textOf, unb64url } from '../crypto/encoding.js';
import type { Signer } from '../crypto/Signer.js';
import type { Verifier } from '../crypto/Verifier.js';

/** A compact JWS: a header and a payload anyone can read, and a signature only one key could have made. */
export class SignedToken {
  /** How far two clocks may stand apart. */
  private static readonly SKEW_MS = 30_000;

  private constructor(
    private readonly what: string,
    private readonly encodedHeader: string,
    private readonly encodedPayload: string,
    private readonly encodedSignature: string,
  ) {}

  static async sign(header: object, payload: object, signer: Signer): Promise<string> {
    const signed = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;

    return `${signed}.${b64url(await signer.sign(bytesOf(signed)))}`;
  }

  /** Reads a token, `what` naming it in a refusal. */
  static parse(token: string, what: string): SignedToken {
    const [header, payload, signature, ...rest] = token.split('.');
    if (!header || !payload || !signature || rest.length > 0)
      throw new Error(`Malformed ${what}`);

    return new SignedToken(what, header, payload, signature);
  }

  /** What it says of itself, not verified yet. */
  get header(): Record<string, unknown> {
    return this.decode(this.encodedHeader);
  }

  /** What it carries, once the signature and the dates hold. */
  async verified(verifier: Verifier): Promise<Record<string, unknown>> {
    const signed = bytesOf(`${this.encodedHeader}.${this.encodedPayload}`);
    if (!(await verifier.verify(signed, unb64url(this.encodedSignature))))
      throw new Error(`Bad ${this.what} signature`);

    const payload = this.decode(this.encodedPayload);
    const now = Date.now();
    if (typeof payload.exp === 'number' && now > payload.exp + SignedToken.SKEW_MS)
      throw new Error(`Expired ${this.what}`);
    if (typeof payload.nbf === 'number' && now < payload.nbf - SignedToken.SKEW_MS)
      throw new Error(`${this.what} not yet valid`);

    return payload;
  }

  private decode(encoded: string): Record<string, unknown> {
    return JSON.parse(textOf(unb64url(encoded))) as Record<string, unknown>;
  }
}
