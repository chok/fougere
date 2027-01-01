import { lowerFirst, upperFirst, type SchemaView } from '@fougere/schema';
import { anchorOf } from './anchorOf.js';
import type { Argument, Arguments, Dependency } from './Dependency.js';

/**
 * What the container files a class under, spelled as the type is written.
 * Ex: `Repository<Post>`, `Facade<PostHandler>`.
 *
 * Documented: [ports](https://fougere.dev/docs/concepts/port).
 */
export class Key {
  static readonly HANDLER = 'Handler';

  /** The types that read an entity's rows, so a view asks for those of the entity it is cut from. */
  private static readonly READS_ROWS = new Set(['Repository', 'Storage']);

  /** `Repository` of `Repository<Post>`; nothing for a class named alone. */
  readonly port: string | undefined;

  readonly subjects: readonly string[];

  constructor(text: string) {
    const [, port, inside] = /^([\w$]+)<(.*)>$/s.exec(text) ?? [];
    this.port = port;
    this.subjects = port === undefined ? [] : Key.topLevel(inside!);
  }

  static join(port: string, ...subjects: readonly string[]): string {
    return `${port}<${subjects.join(', ')}>`;
  }

  /** Ex: `Repository<Post>` for `['Repository', PostCard]`, a view of `Post`. */
  static fromDependency(dependency: Argument): string {
    if (typeof dependency === 'string') return dependency;
    if (Key.isSchema(dependency)) return dependency.name;
    const [type, ...args] = dependency;
    const readsRows = Key.READS_ROWS.has(type);

    return Key.join(
      type,
      ...args.map((one) =>
        Key.fromDependency(readsRows && Key.isSchema(one) ? anchorOf(one) : one),
      ),
    );
  }

  /** The same dependency, one written as a text with its arguments apart. */
  static toDependency(dependency: Dependency): Dependency {
    if (typeof dependency !== 'string') return dependency;
    const { port, subjects } = new Key(dependency);

    return port === undefined
      ? dependency
      : [port, ...subjects.map((subject) => Key.toDependency(subject))];
  }

  /** What a generic class asks for, once its parameters stand for something. */
  static bind(dependency: Dependency, args: Arguments): Dependency;
  static bind(dependency: Argument, args: Arguments): Argument;
  static bind(dependency: Argument, args: Arguments): Argument {
    if (typeof dependency === 'string') {
      return (
        args.get(dependency) ??
        dependency.replace(/[\w$]+/g, (name) =>
          Key.fromDependency(args.get(name) ?? name),
        )
      );
    }
    if (Key.isSchema(dependency)) return dependency;
    const [type, ...own] = dependency;

    return [type, ...own.map((one) => Key.bind(one, args))];
  }

  private static isSchema(value: Argument): value is SchemaView {
    return typeof value === 'function';
  }

  static storage(entity: string): string {
    return Key.join('Storage', upperFirst(entity));
  }

  static repository(entity: string): string {
    return Key.join('Repository', upperFirst(entity));
  }

  static present(entity: string): string {
    return Key.join('Present', upperFirst(entity));
  }

  static collect(type: string): string {
    return Key.join('Collect', upperFirst(type));
  }

  /** What a collector answers is judged by the class filed here. */
  static collected(type: string): string {
    return `${Key.collect(type)}:collected`;
  }

  /** Ex: `Emit<PostPublished>`, and `Emit<CanBook, Verdict>` when the announcer waits for answers. */
  static emit(event: string, answer?: string): string {
    return Key.join(
      'Emit',
      ...[event, answer].filter((one) => one !== undefined).map(upperFirst),
    );
  }

  /** Ex: `Transaction<[Account, Ledger]>`. */
  static transaction(entities: readonly string[]): string {
    return Key.join('Transaction', `[${entities.map(upperFirst).join(', ')}]`);
  }

  /** Ex: `Facade<PostHandler>`, `admin:Facade<PostHandler>` on a surface. */
  static facade(address: string, surface?: string): string {
    const key = Key.join('Facade', `${upperFirst(address)}${Key.HANDLER}`);

    return surface ? `${surface}:${key}` : key;
  }

  /**
   * The address a handler answers at, read off its class name or the key of its facade.
   * Ex: `PostHandler` → `post`.
   */
  static address(name: string): string {
    const handler = new Key(name).handler() ?? name;

    return lowerFirst(
      handler.endsWith(Key.HANDLER) ? handler.slice(0, -Key.HANDLER.length) : handler,
    );
  }

  static contracts(address: string, surface?: string): string {
    return `${Key.facade(address, surface)}:contracts`;
  }

  /** The entity whose computed fields it names: `Post`, of `Present<Post>`. */
  presentedEntity(): string | undefined {
    return this.subjectsOf('Present')?.[0];
  }

  /** The subjects of a key of that port, `undefined` for any other. */
  subjectsOf(port: string): readonly string[] | undefined {
    return this.port === port ? this.subjects : undefined;
  }

  emittedEvent(): string | undefined {
    return this.port === 'Emit' && this.subjects.length === 1
      ? lowerFirst(this.subjects[0]!)
      : undefined;
  }

  awaitedEvent(): string | undefined {
    return this.port === 'Emit' && this.subjects.length === 2
      ? lowerFirst(this.subjects[0]!)
      : undefined;
  }

  /** The handler a default facade stands in front of. */
  handler(): string | undefined {
    return this.subjectsOf('Facade')?.[0];
  }

  transacted(): string[] | undefined {
    return this.subjectsOf('Transaction')?.[0]
      ?.replace(/^\[|\]$/g, '')
      .split(',')
      .map((one) => one.trim())
      .filter(Boolean);
  }

  /** The one entity whose rows it names, `undefined` for an aggregate. */
  entityOf(port: 'Storage' | 'Repository'): string | undefined {
    return this.port === port && this.subjects.length === 1
      ? this.subjects[0]
      : undefined;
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
