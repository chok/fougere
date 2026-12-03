import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

/** One installed copy of this package, and the registries it made. */
interface Copy {
  at: string;
  made: Set<Registry<unknown>>;
}

const shared = globalThis as unknown as Record<symbol, Copy[] | undefined>;
const copies = (shared[Symbol.for('@fougere/registry')] ??= []);
const here: Copy = { at: import.meta.url, made: new Set() };
copies.push(here);

/** What a reload replaced — told to whoever reloaded, since this package holds no logger. */
export type Replaced = (registry: string, name: string) => void;

/**
 * The answers a package registers, one per name.
 * Ex: `Generators.register('nanoid', nanoid)`.
 */
export class Registry<T> {
  private static replaced: Replaced | undefined;

  private readonly held: Map<string, T>;

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries?: Iterable<readonly [string, T]>,
  ) {
    this.held = new Map(entries);
    here.made.add(this as Registry<unknown>);
  }

  /** Every registry this process made, each by its label and the names it answers. */
  static every(): { label: string; names: string[] }[] {
    return [...here.made].map((one) => ({ label: one.label, names: one.names }));
  }

  /** Runs `reload`, during which a second answer under a name replaces the first. */
  static async reloading<R>(reload: () => Promise<R>, replaced: Replaced = () => {}): Promise<R> {
    const outer = Registry.replaced;
    Registry.replaced = replaced;
    try {
      return await reload();
    } finally {
      Registry.replaced = outer;
    }
  }

  register(name: string, value: T): T {
    const held = this.held.get(name);
    if (held !== undefined && held !== value) {
      const replaced = Registry.replaced;
      if (!replaced) {
        throw new RegistryError(
          `Two ${this.label}s are named '${name}'. Rename one, or use replace() to replace the first.`,
        );
      }
      replaced(this.label, name);
    }

    this.held.set(name, value);

    return value;
  }

  /** The answer as a value — exported from `vocabulary/`, registered by the frond that states it. */
  term(name: string, value: T): Term<T> {
    return new Term(this, name, value);
  }

  replace(name: string, value: T): T {
    if (!this.held.has(name)) {
      throw new RegistryError(`No ${this.label} is named '${name}', so it cannot be replaced. Use register().`);
    }

    this.held.set(name, value);

    return value;
  }

  find(name: string): T | undefined {
    return this.held.get(name);
  }

  resolve(name: string, path?: string): T {
    const found = this.find(name);

    if (found !== undefined) return found;

    const elsewhere = this.answeredElsewhere(name);
    const advice = elsewhere
      ? ` It is registered in another copy of @fougere/registry, installed in ${installOf(elsewhere.at)}, where this one is installed in ${installOf(here.at)}: install Fougere once, so that every package reads the same registries.`
      : `${this.hint ? ` To add one, ${this.hint}.` : ''}`;

    throw new RegistryError(
      `${path ? `${path}: ` : ''}Unknown ${this.label} '${name}'. Known: ${this.names.join(', ') || 'none'}.${advice}`,
    );
  }

  private answeredElsewhere(name: string): Copy | undefined {
    return copies.find((copy) => copy.at !== here.at
      && [...copy.made].some((registry) => registry.label === this.label && registry.find(name) !== undefined));
  }

  get names(): string[] {
    return [...this.held.keys()];
  }

  get entries(): [string, T][] {
    return [...this.held];
  }

  get all(): T[] {
    return [...this.held.values()];
  }
}

function installOf(at: string): string {
  const path = at.startsWith('file://') ? decodeURIComponent(new URL(at).pathname) : at;

  return path.split('/@fougere/registry/')[0] ?? path;
}
