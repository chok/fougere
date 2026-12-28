import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

export interface RegisterOptions {
  replace?: boolean;
}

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

  /** `replace` stands in place of the value a name has; without it, a second value is refused. */
  register(name: string, value: T, { replace = false }: RegisterOptions = {}): void {
    const existing = this.find(name);

    if (!replace && existing !== undefined && existing !== value) {
      throw new RegistryError(
        `The ${this.label} '${name}' is registered twice, with two different values. Rename one, or pass { replace: true } to replace the first. ` +
          'A file of your project is read again when it changes: there, export a term() from vocabulary/ instead.',
      );
    }

    this.values.set(name, value);
  }

  term(name: string, value: T, options?: RegisterOptions): Term<T> {
    return new Term(this, name, value, options);
  }

  remove(name: string): void {
    this.values.delete(name);
  }

  find(name: string): T | undefined {
    return this.values.get(name);
  }

  resolve(name: string): T {
    const value = this.find(name);
    if (value === undefined) throw this.unknown(name);

    return value;
  }

  get names(): string[] {
    return [...this.values.keys()];
  }

  get entries(): [string, T][] {
    return [...this.values];
  }

  private unknown(name: string): RegistryError {
    const names = this.names.join(', ') || 'none';
    const hint = this.hint ? ` To add one, ${this.hint}.` : '';

    return new RegistryError(`Unknown ${this.label} '${name}'. Known: ${names}.${hint}`);
  }
}
