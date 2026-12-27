import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

/**
 * Ex: `Sources.register('sqlite', …)` from a package, `Generators.term('ulid', …)` from a project.
 */
export class Registry<T> {
  private static readonly registries = new Set<Registry<unknown>>();

  private readonly fromPackages: Map<string, T>;

  private fromProject = new Map<string, T>();

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries?: Iterable<readonly [string, T]>,
  ) {
    this.fromPackages = new Map(entries);
    Registry.registries.add(this as Registry<unknown>);
  }

  static every(): { label: string; names: string[] }[] {
    return [...Registry.registries].map(({ label, names }) => ({ label, names }));
  }

  /** Puts the terms of a project in place of those it had, all or none, and hands back how to undo it. */
  static install(terms: readonly Term<unknown>[]): () => void {
    const former = [...Registry.registries].map((registry) => ({ registry, values: registry.fromProject }));
    const undo = () => {
      for (const { registry, values } of former) registry.fromProject = values;
    };

    for (const { registry } of former) registry.fromProject = new Map();
    try {
      for (const { registry, name, value } of terms) {
        registry.refuseTaken(name);
        registry.fromProject.set(name, value);
      }
    } catch (refusal) {
      undo();
      throw refusal;
    }

    return undo;
  }

  /** Runs with the terms of a project in place; when it fails, those before them come back. */
  static async installFor<R>(terms: readonly Term<unknown>[], run: () => Promise<R>): Promise<R> {
    const undo = Registry.install(terms);
    try {
      return await run();
    } catch (failure) {
      undo();
      throw failure;
    }
  }

  register(name: string, value: T): T {
    if (this.fromPackages.get(name) === value) return value;
    this.refuseTaken(name);
    this.fromPackages.set(name, value);

    return value;
  }

  term(name: string, value: T): Term<T> {
    return new Term(this, name, value);
  }

  private refuseTaken(name: string): void {
    if (this.find(name) === undefined) return;

    throw new RegistryError(
      `The ${this.label} '${name}' is registered twice, with two different values. Rename one, or use replace() to replace the first. `
        + 'A file of your project is read again when it changes: there, export a term() from vocabulary/ instead.',
    );
  }

  replace(name: string, value: T): T {
    if (!this.fromPackages.has(name)) {
      throw new RegistryError(
        `No ${this.label} is named '${name}', so it cannot be replaced. Use register().`,
      );
    }

    this.fromPackages.set(name, value);

    return value;
  }

  find(name: string): T | undefined {
    return this.fromPackages.get(name) ?? this.fromProject.get(name);
  }

  resolve(name: string, path?: string): T {
    const value = this.find(name);
    if (value !== undefined) return value;

    throw new RegistryError(
      `${path ? `${path}: ` : ''}Unknown ${this.label} '${name}'. Known: ${this.names.join(', ') || 'none'}.${this.advice}`,
    );
  }

  /** Where two copies are installed, what an adapter registers in one is unknown to the other, which stays empty. */
  private get advice(): string {
    const hint = this.hint ? ` To add one, ${this.hint}.` : '';

    return this.names.length > 0
      ? hint
      : `${hint} If it is already done, Fougere is installed twice: \`pnpm why @fougere/registry\` or \`npm ls @fougere/registry\` shows it.`;
  }

  get names(): string[] {
    return this.entries.map(([name]) => name);
  }

  get entries(): [string, T][] {
    return [...this.fromPackages, ...this.fromProject];
  }

  get all(): T[] {
    return this.entries.map(([, value]) => value);
  }
}
