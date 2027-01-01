import type * as NodeCrypto from 'node:crypto';
import type { CryptoPort } from './CryptoPort.js';
import type { Signer } from './Signer.js';
import type { Verifier } from './Verifier.js';

/** Ed25519 through `node:crypto`, the module handed over rather than imported. */
export const nodeCrypto = ({
  createHash,
  createHmac,
  createPrivateKey,
  createPublicKey,
  sign,
  verify,
}: typeof NodeCrypto): CryptoPort => ({
  async sha256(data) {
    return new Uint8Array(createHash('sha256').update(data).digest());
  },

  async signerOf(privateKeyPem): Promise<Signer> {
    const key = createPrivateKey(privateKeyPem);

    return {
      async sign(data) {
        return new Uint8Array(sign(null, data, key));
      },
    };
  },

  async verifierOf(key): Promise<Verifier> {
    const parsed =
      typeof key === 'string'
        ? createPublicKey(key)
        : createPublicKey({ key, format: 'jwk' });

    return {
      async verify(data, signature) {
        return verify(null, data, parsed, signature);
      },
    };
  },

  async macOf(secret) {
    return async (data) =>
      new Uint8Array(createHmac('sha256', secret).update(data).digest());
  },
});
