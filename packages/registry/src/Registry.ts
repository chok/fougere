import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

/**
 * Ex: `Sources.register('sqlite', …)` from a package, `Generators.term('ulid', …)` from a project.
 */
export class Registry<T> {
  private readonly values: Map<string, T>;

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries?: Iterable<readonly [string, T]>,
  ) {
    this.values = new Map(entries);
  }

  register(name: string, value: T): T {
    const existing = this.find(name);

    if (existing !== undefined && existing !== value) {
      throw new RegistryError(
        `The ${this.label} '${name}' is registered twice, with two different values. Rename one, or use replace() to replace the first. ` +
          'A file of your project is read again when it changes: there, export a term() from vocabulary/ instead.',
      );
    }

    this.values.set(name, value);

    return value;
  }

  term(name: string, value: T): Term<T> {
    return new Term(this, name, value);
  }

  replace(name: string, value: T): T {
    if (!this.values.has(name)) {
      throw new RegistryError(
        `No ${this.label} is named '${name}', so it cannot be replaced. Use register().`,
      );
    }

    this.values.set(name, value);

    return value;
  }

  remove(name: string): void {
    this.values.delete(name);
  }

  find(name: string): T | undefined {
    return this.values.get(name);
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
    return [...this.values.keys()];
  }

  get entries(): [string, T][] {
    return [...this.values];
  }

  get all(): T[] {
    return [...this.values.values()];
  }
}
