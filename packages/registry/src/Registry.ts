import { InstalledCopy } from './InstalledCopy.js';
import { RegistryError } from './RegistryError.js';

/**
 * The answers a package registers, one per name.
 * Ex: `export const ulid = Generators.register('ulid', …)`, from a `vocabulary/` file.
 */
export class Registry<T> {
  private static isReloading = false;

  private readonly answers: Map<string, T>;

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries?: Iterable<readonly [string, T]>,
  ) {
    this.answers = new Map(entries);
    InstalledCopy.current.registries.add(this as Registry<unknown>);
  }

  /** Every registry this process made, each by its label and the names it answers. */
  static every(): { label: string; names: string[] }[] {
    return [...InstalledCopy.current.registries].map(({ label, names }) => ({ label, names }));
  }

  /** Runs `reload`, during which a second answer under a name replaces the first. */
  static async reloading<R>(reload: () => Promise<R>): Promise<R> {
    const wasReloading = Registry.isReloading;
    Registry.isReloading = true;
    try {
      return await reload();
    } finally {
      Registry.isReloading = wasReloading;
    }
  }

  register(name: string, answer: T): T {
    const known = this.answers.get(name);
    if (known !== undefined && known !== answer && !Registry.isReloading) {
      throw new RegistryError(`The ${this.label} '${name}' is registered twice, with two answers. Rename one, or use replace() to replace the first.`);
    }

    this.answers.set(name, answer);

    return answer;
  }

  replace(name: string, answer: T): T {
    if (!this.answers.has(name)) {
      throw new RegistryError(`No ${this.label} is named '${name}', so it cannot be replaced. Use register().`);
    }

    this.answers.set(name, answer);

    return answer;
  }

  find(name: string): T | undefined {
    return this.answers.get(name);
  }

  resolve(name: string, path?: string): T {
    const answer = this.find(name);
    if (answer !== undefined) return answer;

    throw new RegistryError(
      `${path ? `${path}: ` : ''}Unknown ${this.label} '${name}'. Known: ${this.names.join(', ') || 'none'}.${this.adviceFor(name)}`,
    );
  }

  private adviceFor(name: string): string {
    const other = InstalledCopy.answering(this.label, name);
    if (other) {
      return ` It is registered in another copy of @fougere/registry, installed in ${other.directory}, where this one is installed in `
        + `${InstalledCopy.current.directory}: install Fougere once, so that every package reads the same registries.`;
    }

    return this.hint ? ` To add one, ${this.hint}.` : '';
  }

  get names(): string[] {
    return [...this.answers.keys()];
  }

  get entries(): [string, T][] {
    return [...this.answers];
  }

  get all(): T[] {
    return [...this.answers.values()];
  }
}
