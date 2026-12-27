import { RegistryError } from './RegistryError.js';
import { Term } from './Term.js';

/**
 * Ex: `Sources.register('sqlite', …)` from a package, `Generators.term('ulid', …)` from a project.
 */
export class Registry<T> {
  private static readonly registries = new Set<Registry<unknown>>();

  private readonly answers: Map<string, T>;

  /** Those of the project, beside what the packages registered. */
  private words = new Map<string, T>();

  constructor(
    readonly label: string,
    private readonly hint?: string,
    entries?: Iterable<readonly [string, T]>,
  ) {
    this.answers = new Map(entries);
    Registry.registries.add(this as Registry<unknown>);
  }

  static every(): { label: string; names: string[] }[] {
    return [...Registry.registries].map(({ label, names }) => ({ label, names }));
  }

  /** Puts the words of a project in place of those it had, all or none, and hands back how to undo it. */
  static teach(terms: readonly Term<unknown>[]): () => void {
    const former = [...Registry.registries].map((registry) => ({ registry, words: registry.words }));
    const undo = () => {
      for (const { registry, words } of former) registry.words = words;
    };

    for (const { registry } of former) registry.words = new Map();
    try {
      for (const { registry, name, answer } of terms) registry.words.set(registry.free(name), answer);
    } catch (refusal) {
      undo();
      throw refusal;
    }

    return undo;
  }

  /** Runs with the words of a project in place; when it fails, those before them come back. */
  static async teaching<R>(terms: readonly Term<unknown>[], run: () => Promise<R>): Promise<R> {
    const undo = Registry.teach(terms);
    try {
      return await run();
    } catch (failure) {
      undo();
      throw failure;
    }
  }

  register(name: string, answer: T): T {
    if (this.answers.get(name) !== answer) this.answers.set(this.free(name), answer);

    return answer;
  }

  term(name: string, answer: T): Term<T> {
    return new Term(this, name, answer);
  }

  /** The name, refused when it is answered already. */
  private free(name: string): string {
    if (this.find(name) === undefined) return name;

    throw new RegistryError(
      `The ${this.label} '${name}' is registered twice, with two answers. Rename one, or use replace() to replace the first. `
        + 'A file of your project is read again when it changes: there, export a term() from vocabulary/ instead.',
    );
  }

  replace(name: string, answer: T): T {
    if (!this.answers.has(name)) {
      throw new RegistryError(
        `No ${this.label} is named '${name}', so it cannot be replaced. Use register().`,
      );
    }

    this.answers.set(name, answer);

    return answer;
  }

  find(name: string): T | undefined {
    return this.answers.get(name) ?? this.words.get(name);
  }

  resolve(name: string, path?: string): T {
    const answer = this.find(name);
    if (answer !== undefined) return answer;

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
    return [...this.answers, ...this.words];
  }

  get all(): T[] {
    return this.entries.map(([, answer]) => answer);
  }
}
