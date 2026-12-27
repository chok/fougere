import type { Registry } from './Registry.js';

/** One installed copy of this package and the registries it made: two of them share nothing, and each looks empty to the other. */
export class InstalledCopy {
  private static readonly shared = globalThis as unknown as Record<symbol, InstalledCopy[] | undefined>;

  private static readonly all = (InstalledCopy.shared[Symbol.for('fougere.registry.copies')] ??= []);

  /** The one this code belongs to. */
  static readonly current = InstalledCopy.join();

  readonly registries = new Set<Registry<unknown>>();

  private constructor(private readonly url: string) {}

  private static join(): InstalledCopy {
    const copy = new InstalledCopy(import.meta.url);
    InstalledCopy.all.push(copy);

    return copy;
  }

  /** The other copy where a registry of this label answers the name. */
  static answering(label: string, name: string): InstalledCopy | undefined {
    return InstalledCopy.all.find((copy) => copy.url !== InstalledCopy.current.url
      && [...copy.registries].some((registry) => registry.label === label && registry.find(name) !== undefined));
  }

  /** The `node_modules` it is installed in. */
  get directory(): string {
    const path = this.url.startsWith('file://') ? decodeURIComponent(new URL(this.url).pathname) : this.url;

    return path.split('/@fougere/registry/')[0] ?? path;
  }
}
