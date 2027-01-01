import { Registry } from '@fougere/registry';
import { ConfigEntry } from '../ConfigEntry.js';
import type { CallIdentity } from '../identity/CallIdentity.js';
import type { Transport } from '../wire/Transport.js';

/**
 * What carries a call to an address whose scheme names it.
 * Ex: `http` for `processes: { blog: { url: 'http://…' } }`.
 *
 * Documented: [extension points](https://fougere.dev/docs/extending/extension-points).
 */
export interface TransportType {
  open(address: URL, identity: CallIdentity): Transport;
}

class TransportRegistry extends Registry<TransportType> {
  /** The transport an address stands for, refused under `path` when no package answers its scheme. */
  open(address: string, identity: CallIdentity, path: string): Transport {
    const url = TransportRegistry.urlOf(address, path);
    const scheme = url.protocol.slice(0, -1);

    return new ConfigEntry(path).named(this, scheme).open(url, identity);
  }

  private static urlOf(address: string, path: string): URL {
    try {
      return new URL(address);
    } catch {
      return new ConfigEntry(path).refuse(
        'address-invalid',
        `'${address}' is not an address — write it with its scheme, as in 'http://127.0.0.1:4100'.`,
      );
    }
  }
}

export const Transports = new TransportRegistry(
  'transport',
  'import the package that provides it',
);
