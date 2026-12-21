import { crypto } from '#crypto';
import type { PublicJwk } from '../crypto/PublicJwk.js';
import type { Signer } from '../crypto/Signer.js';
import type { Verifier } from '../crypto/Verifier.js';
import { b64url, unb64url, bytesOf, textOf, unb64 } from '../crypto/encoding.js';
import type { SignedCall } from '../wire/SignedCall.js';
import type { FrondIdentity } from './FrondIdentity.js';
import type { VerifiedCall } from './VerifiedCall.js';

const ENVELOPE_TTL_MS = 60_000;

const SKEW_MS = 30_000;

async function digestOf(input: unknown): Promise<string> {
  const canonical = input === undefined
    ? { kind: 'undefined' }
    : { kind: 'value', value: input };

  return b64url(await crypto.sha256(bytesOf(JSON.stringify(canonical))));
}

async function boundTo(call: SignedCall) {
  return {
    address: call.address,
    op: call.op,
    params: call.params ?? {},
    query: call.query ?? {},
    input: await digestOf(call.input),
    ...(call.args === undefined ? {} : { args: await digestOf(call.args) }),
    ...(call.runAt === undefined ? {} : { runAt: call.runAt }),
  };
}

async function signJws(header: object, payload: object, signer: Signer): Promise<string> {
  const signingInput = `${b64url(JSON.stringify(header))}.${b64url(JSON.stringify(payload))}`;

  return `${signingInput}.${b64url(await signer.sign(bytesOf(signingInput)))}`;
}

async function verifyJws(token: string, verifier: Verifier, what: string): Promise<Record<string, unknown>> {
  const [encodedHeader, encodedPayload, encodedSignature, ...rest] = token.split('.');
  if (!encodedHeader || !encodedPayload || !encodedSignature || rest.length > 0) throw new Error(`Malformed ${what}`);
  if (!await verifier.verify(bytesOf(`${encodedHeader}.${encodedPayload}`), unb64url(encodedSignature))) {
    throw new Error(`Bad ${what} signature`);
  }
  const payload = JSON.parse(textOf(unb64url(encodedPayload))) as Record<string, unknown>;
  const now = Date.now();
  if (typeof payload.exp === 'number' && now > payload.exp + SKEW_MS) throw new Error(`Expired ${what}`);
  if (typeof payload.nbf === 'number' && now < payload.nbf - SKEW_MS) throw new Error(`${what} not yet valid`);

  return payload;
}

function headerOf(token: string): Record<string, unknown> {
  const encodedHeader = token.split('.')[0];
  if (!encodedHeader) throw new Error('Malformed envelope');

  return JSON.parse(textOf(unb64url(encodedHeader))) as Record<string, unknown>;
}

/** Sign one call, whole. */
export async function signEnvelope(identity: FrondIdentity, call: SignedCall): Promise<string> {
  return sealWith(await crypto.signerOf(identity.privateKey), identity.grant, call);
}

async function sealWith(signer: Signer, grant: string, call: SignedCall): Promise<string> {
  const claims = grant.split('.')[1];
  if (!claims) throw new Error('Malformed grant: FOUGERE_GRANT is not what `fougere grant` printed. Print it again and set it whole.');
  const now = Date.now();
  const { sub } = JSON.parse(textOf(unb64url(claims))) as { sub: string };

  return signJws(
    { alg: 'EdDSA', typ: 'fougere-call', grant },
    { iss: sub, state: call.state ?? {}, bound: await boundTo(call), iat: now, exp: now + ENVELOPE_TTL_MS },
    signer,
  );
}

/** Establish the caller, or throw. */
export async function verifyEnvelope(token: string, rootPublicKey: string, presented: SignedCall): Promise<VerifiedCall> {
  return openWith(await crypto.verifierOf(rootPublicKey), token, presented);
}

async function openWith(root: Verifier, token: string, presented: SignedCall): Promise<VerifiedCall> {
  const { grant } = headerOf(token);
  if (typeof grant !== 'string') throw new Error('Envelope carries no grant');

  const granted = await verifyJws(grant, root, 'grant');
  if (typeof granted.sub !== 'string' || typeof granted.jwk !== 'object' || granted.jwk === null) {
    throw new Error('Grant names no frond');
  }

  const payload = await verifyJws(token, await crypto.verifierOf(granted.jwk as PublicJwk), 'envelope');

  if (payload.iss !== granted.sub) throw new Error(`Envelope signed by '${granted.sub}' claims to be '${String(payload.iss)}'`);

  const bound = JSON.stringify(payload.bound);
  if (bound !== JSON.stringify(await boundTo(presented))) {
    throw new Error(`Envelope was signed for a different call than ${presented.address}.${presented.op}`);
  }

  return {
    caller: granted.sub,
    state: (payload.state as Record<string, unknown>) ?? {},
  };
}

/** The two halves a boot needs, and the environment they come from. */
export interface CallIdentity {
  /** Signs an outgoing call, whole. */
  sign?: (call: SignedCall) => Promise<string>;
  /** Establishes an incoming caller, against the call that actually arrived. */
  verify?: (identity: string, presented: SignedCall) => Promise<VerifiedCall>;
  /** Refuse an unsigned call. True exactly when a root is trusted. */
  requireIdentity: boolean;
}

function pemOf(value: string): string {
  return value.trimStart().startsWith('-----') ? value : textOf(unb64(value));
}

/** What the deployment injected, read once at boot. */
export async function identityFromEnv(env: Record<string, string | undefined> = envOfProcess()): Promise<CallIdentity> {
  const root = env.FOUGERE_ROOT_KEY ? pemOf(env.FOUGERE_ROOT_KEY) : undefined;
  const privateKey = env.FOUGERE_KEY ? pemOf(env.FOUGERE_KEY) : undefined;
  const grant = env.FOUGERE_GRANT;

  const signer = privateKey ? await crypto.signerOf(privateKey) : undefined;
  const rootKey = root ? await crypto.verifierOf(root) : undefined;

  return {
    ...(signer && grant ? { sign: (call: SignedCall) => sealWith(signer, grant, call) } : {}),
    ...(rootKey ? { verify: (identity: string, presented: SignedCall) => openWith(rootKey, identity, presented) } : {}),
    requireIdentity: Boolean(root),
  };
}

function envOfProcess(): Record<string, string | undefined> {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process;

  return proc?.env ?? {};
}
