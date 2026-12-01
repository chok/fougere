import type * as NodeCrypto from 'node:crypto';
import { nodeBuiltin } from '../nodeBuiltin.js';
import type { CryptoPort } from './CryptoPort.js';
import { nodeCrypto } from './node.js';
import { webCrypto } from './webcrypto.js';

const builtin = nodeBuiltin<typeof NodeCrypto>('node:crypto');

/** `node:crypto` where this runtime hands it over, and WebCrypto where it does not. */
export const crypto: CryptoPort = builtin ? nodeCrypto(builtin) : webCrypto;
