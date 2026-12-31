import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

export interface RegisterOptions {
  force?: boolean;
}

/**
 * Ex: `Sources.register('sqlite', …)` from a package, `Generators.term('ulid', …)` from a project.
 */
export class Registry<T> {
  private readonly values = new Map<string, T>();

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries: Iterable<readonly [string, T]> = [],
  ) {
    for (const [name, value] of entries) this.add(name, value, false);
  }

  /** `force` registers the value even when the name has another; without it, a second value is refused. */
  register(name: string, value: T, { force = false }: RegisterOptions = {}): void {
    this.add(name, value, force);
  }

  private add(name: string, value: T, force: boolean): void {
    const existing = this.values.get(name);
    const isTaken = this.values.has(name);

    if (!force && isTaken && existing !== value) {
      throw new RegistryError(
        `The ${this.label} '${name}' is registered twice, with two different values. Rename one, or pass { force: true } to take the place of the first. ` +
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
    if (!this.values.has(name)) throw this.unknown(name);

    return this.values.get(name) as T;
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
