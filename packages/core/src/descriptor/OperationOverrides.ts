import { RouteAddress } from '../wire/RouteAddress.js';
import type { Diagnostic } from '../diagnostic.js';
import type { FrondDescriptor } from './FrondDescriptor.js';

export type OperationOverrideEntry = NonNullable<FrondDescriptor['operationsOverrides']>[string];

/**
 * What a frond's `operations:` says, keyed by address and operation.
 * Ex: `'post.list'`.
 */
export class OperationOverrides {
  private constructor(private readonly frond: FrondDescriptor) {}

  static of(frond: FrondDescriptor): OperationOverrides {
    return new OperationOverrides(frond);
  }

  /** What is said about the ops one address answers, by op name. */
  forAddress(address: string): Map<string, OperationOverrideEntry> {
    return new Map(this.entries()
      .filter(([route]) => route?.address === address)
      .map(([route, entry]) => [route!.operation, entry]));
  }

  get(address: string, operation: string): OperationOverrideEntry | undefined {
    return this.frond.operationsOverrides?.[new RouteAddress({ address, operation }).toString()];
  }

  /** A key that names no op of this frond: a bare name, or an address the frond does not serve. */
  refusals(): Diagnostic[] {
    const served = [...new Set(this.frond.handlers.map((handler) => handler.address))];

    return this.entries().flatMap(([route, , key]) => {
      if (route && served.includes(route.address)) return [];

      const message = route
        ? `operations: '${key}' names the address '${route.address}', which ${this.frond.name} does not serve. `
          + `It serves ${served.join(', ') || 'nothing'}.`
        : `operations: '${key}' names no address. An op is named '<address>.<op>' — `
          + `${served.length === 1 ? `'${served[0]}.${key}'` : served.map((address) => `'${address}.${key}'`).join(' or ')}.`;

      return [{
        severity: 'blocking' as const,
        code: 'operation-override-unaddressed',
        filePath: this.frond.source.path ? `${this.frond.source.path}/frond.config.ts` : this.frond.name,
        frond: this.frond.name,
        subject: key,
        message,
      }];
    });
  }

  private entries(): [RouteAddress | undefined, OperationOverrideEntry, string][] {
    return Object.entries(this.frond.operationsOverrides ?? {})
      .map(([key, entry]) => [RouteAddress.parse(key), entry, key]);
  }
}
