import { lowerFirst, upperFirst } from '@fougere/schema';

/**
 * What the container files a class under, spelled as the type is written.
 * Ex: `Repository<Post>`, `Facade<PostHandler>`.
 *
 * Documented: [ports](https://fougere.dev/docs/concepts/port).
 */
export class Key {
  static readonly HANDLER = 'Handler';

  /** `Repository` of `Repository<Post>`; nothing for a class named alone. */
  readonly port: string | undefined;

  readonly subjects: readonly string[];

  constructor(text: string) {
    const [, port, inside] = /^([\w$]+)<(.*)>$/s.exec(text) ?? [];
    this.port = port;
    this.subjects = port === undefined ? [] : Key.topLevel(inside!);
  }

  static of(port: string, ...subjects: readonly string[]): string {
    return `${port}<${subjects.join(', ')}>`;
  }

  static storage(entity: string): string {
    return Key.of('Storage', upperFirst(entity));
  }

  static repository(entity: string): string {
    return Key.of('Repository', upperFirst(entity));
  }

  static present(entity: string): string {
    return Key.of('Present', upperFirst(entity));
  }

  static collect(type: string): string {
    return Key.of('Collect', upperFirst(type));
  }

  /** What a collector answers is judged by the class filed here. */
  static collected(type: string): string {
    return `${Key.collect(type)}:collected`;
  }

  /** Ex: `Emit<PostPublished>`, and `Emit<CanBook, Verdict>` when the announcer waits for answers. */
  static emit(event: string, answer?: string): string {
    return Key.of('Emit', ...[event, answer].filter((one) => one !== undefined).map(upperFirst));
  }

  /** Ex: `Transaction<[Account, Ledger]>`. */
  static transaction(entities: readonly string[]): string {
    return Key.of('Transaction', `[${entities.map(upperFirst).join(', ')}]`);
  }

  /** Ex: `Facade<PostHandler>`, `admin:Facade<PostHandler>` on a surface. */
  static facade(address: string, surface?: string): string {
    const key = Key.of('Facade', `${upperFirst(address)}${Key.HANDLER}`);

    return surface ? `${surface}:${key}` : key;
  }

  /** The operations behind a facade. */
  static contracts(address: string, surface?: string): string {
    return `${Key.facade(address, surface)}:contracts`;
  }

  /** The subjects of a key of that port, `undefined` for any other. */
  subjectsOf(port: string): readonly string[] | undefined {
    return this.port === port ? this.subjects : undefined;
  }

  /** The event it announces without waiting. */
  emittedEvent(): string | undefined {
    return this.port === 'Emit' && this.subjects.length === 1 ? lowerFirst(this.subjects[0]!) : undefined;
  }

  /** The event it announces and waits on. */
  awaitedEvent(): string | undefined {
    return this.port === 'Emit' && this.subjects.length === 2 ? lowerFirst(this.subjects[0]!) : undefined;
  }

  /** The handler a default facade stands in front of. */
  handler(): string | undefined {
    return this.subjectsOf('Facade')?.[0];
  }

  /** The entities a `Transaction` writes. */
  transacted(): string[] | undefined {
    return this.subjectsOf('Transaction')?.[0]?.replace(/^\[|\]$/g, '').split(',').map((one) => one.trim()).filter(Boolean);
  }

  /** The one entity whose rows it names, `undefined` for an aggregate. */
  entityOf(port: 'Storage' | 'Repository'): string | undefined {
    return this.port === port && this.subjects.length === 1 ? this.subjects[0] : undefined;
  }

  private static topLevel(inside: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let at = 0; at < inside.length; at++) {
      const char = inside[at];
      if (char === '<' || char === '[') depth++;
      else if (char === '>' || char === ']') depth--;
      else if (char === ',' && depth === 0) {
        parts.push(inside.slice(start, at).trim());
        start = at + 1;
      }
    }
    parts.push(inside.slice(start).trim());

    return parts.filter(Boolean);
  }
}
