import type { ProviderEntry } from './ProviderEntry.js';

/**
 * Each port, with the concrete classes that could answer it, in scan order.
 *
 * Documented: [ports](https://fougere.dev/docs/concepts/port).
 */
export class PortCandidates {
  private readonly byPort = new Map<string, ProviderEntry[]>();

  constructor(
    providers: readonly ProviderEntry[],
    private readonly isRegistered: (name: string) => boolean,
  ) {
    for (const provider of providers.filter((one) => !one.abstract)) {
      for (const port of this.portsOf(provider))
        this.byPort.set(port, [...(this.byPort.get(port) ?? []), provider]);
    }
  }

  get entries(): [string, ProviderEntry[]][] {
    return [...this.byPort];
  }

  has(port: string): boolean {
    return this.byPort.has(port);
  }

  private portsOf(provider: ProviderEntry): string[] {
    const declared = provider.implements ?? [];
    const isDeclared = (port: string) =>
      declared.some((key) => key === port || key.startsWith(`${port}<`));

    return [
      ...declared,
      ...this.ancestorsOf(provider).filter((port) => !isDeclared(port)),
    ];
  }

  /** The classes above it, up to the highest one something answers; a wrapper stops at the class it asks for. */
  private ancestorsOf(provider: ProviderEntry): string[] {
    const ownName = provider.name ?? provider.ctor.name;
    const ancestors: string[] = [];
    for (
      let ancestor = this.parentOf(provider.ctor);
      ancestor?.name;
      ancestor = this.parentOf(ancestor)
    ) {
      if (provider.deps.includes(ancestor.name)) return [ancestor.name];
      if (ancestor.name !== ownName) ancestors.push(ancestor.name);
    }
    const highest = ancestors.findLastIndex(this.isRegistered);

    return ancestors.slice(0, highest + 1);
  }

  private parentOf(ctor: object): { name?: string } | null {
    return Object.getPrototypeOf(ctor) as { name?: string } | null;
  }
}
