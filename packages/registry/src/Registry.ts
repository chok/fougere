import { RegistryError } from './RegistryError.js';

/**
 * Ex: `export const ulid = Generators.register('ulid', …)`, from a `vocabulary/` file.
 */
export class Registry<T> {
  private static readonly registries = new Set<Registry<unknown>>();

  private static isReloading = false;

  private readonly answers: Map<string, T>;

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
      throw new RegistryError(
        `The ${this.label} '${name}' is registered twice, with two answers. Rename one, or use replace() to replace the first.`,
      );
    }

    this.answers.set(name, answer);

    return answer;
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
    return this.answers.get(name);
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

    return this.answers.size > 0
      ? hint
      : `${hint} If it is already done, Fougere is installed twice: \`pnpm why @fougere/registry\` or \`npm ls @fougere/registry\` shows it.`;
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
