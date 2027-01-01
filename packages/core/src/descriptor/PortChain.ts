import { nameOf } from './FrondDescriptor.js';
import type { ProviderEntry } from './ProviderEntry.js';

/** What answers a port in a frond: the wrappers in front of it, from the outside in, then the class that realizes it. */
export class PortChain {
  constructor(
    readonly port: string,
    readonly providers: readonly ProviderEntry[],
  ) {}

  /** The providers declared in front of a port: they implement it and ask for it. */
  static wrappersOf<P extends Pick<ProviderEntry, 'implements' | 'deps'>>(
    port: string,
    providers: readonly P[],
  ): P[] {
    return providers.filter(
      (provider) => provider.implements?.includes(port) && provider.deps.includes(port),
    );
  }

  get names(): string[] {
    return this.providers.map(nameOf);
  }

  /** The class that realizes the port, `undefined` when the last one is a wrapper too: it stands in front of what core answers. */
  get realization(): ProviderEntry | undefined {
    const last = this.providers.at(-1);

    return last && !last.deps.includes(this.port) ? last : undefined;
  }

  get wrappers(): readonly ProviderEntry[] {
    return this.realization ? this.providers.slice(0, -1) : this.providers;
  }

  isEmpty(): boolean {
    return this.providers.length === 0;
  }

  toString(): string {
    return this.providers.map((provider) => provider.ctor.name).join(' → ');
  }
}
