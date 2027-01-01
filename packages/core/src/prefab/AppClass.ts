import type { RegisterOptions } from '@fougere/container';
import type { SchemaView } from '@fougere/schema';
import type { AbstractCtor } from '../Ctor.js';
import { anchorOf } from '../wire/anchorOf.js';
import { Key } from '../wire/Key.js';
import type { Extended } from './Extended.js';
import { Present } from './Present.js';

interface Method {
  name: string;
  isPrivate?: true;
}

interface ClassEntry {
  ctor: unknown;
  deps?: readonly string[];
  extends?: Extended;
  /** The methods of a presenter, as far as TypeScript told of them. */
  fieldMeta?: readonly Method[];
}

/**
 * What core recognizes in a class of an app: what it extends, and what follows from it.
 * Ex: `new AppClass({ ctor: PostPresenter }).isPresenter()`.
 */
export class AppClass {
  private readonly ctor: Function | undefined;

  private readonly deps: readonly string[];

  private readonly extended: Extended | undefined;

  private readonly fieldMeta: readonly Method[];

  constructor({ ctor, deps = [], extends: extended, fieldMeta = [] }: ClassEntry) {
    this.ctor = typeof ctor === 'function' ? ctor : undefined;
    this.deps = deps;
    this.extended = extended;
    this.fieldMeta = fieldMeta;
  }

  isRepository(): boolean {
    return this.isBuiltOn('repository');
  }

  isCollector(): boolean {
    return this.isBuiltOn('collect');
  }

  isPresenter(): boolean {
    return this.isBuiltOn('present');
  }

  /**
   * The entities a repository keeps the rows of, in order.
   * Ex: `Bank extends Repository<Account, Ledger>` → `['Account', 'Ledger']`.
   */
  get entities(): string[] {
    if (!this.isRepository()) return [];

    return (
      this.extended?.slice(1).map((entity) => anchorOf(entity).name) ?? this.storages
    );
  }

  /** The entities whose `Storage<…>` its constructor asks for, in order. */
  get storages(): string[] {
    return this.deps.flatMap((dep) => new Key(dep).subjectsOf('Storage') ?? []);
  }

  /** The one view it is built on, which is then what it answers. */
  get view(): SchemaView | undefined {
    const [, subject, ...others] = this.extended ?? [];

    return subject && others.length === 0 && AppClass.isView(subject)
      ? subject
      : undefined;
  }

  /** The computed fields of a presenter: its methods, those TypeScript keeps private left out. */
  get fields(): string[] {
    const privateNames = new Set(
      this.fieldMeta.filter(({ isPrivate }) => isPrivate).map(({ name }) => name),
    );

    return this.methods.filter((name) => !privateNames.has(name));
  }

  /** The methods written over `Present`, the classes between included. */
  private get methods(): string[] {
    const methods = new Set<string>();
    for (
      let level = this.ctor?.prototype;
      level && level !== Object.prototype && level !== Present.prototype;
      level = Object.getPrototypeOf(level)
    ) {
      for (const name of Object.getOwnPropertyNames(level)) {
        if (name !== 'constructor' && typeof level[name] === 'function')
          methods.add(name);
      }
    }

    return [...methods];
  }

  /** One that closes is built once per scope, which closes it; any other is built for each class that asks for it. */
  get lifetime(): Pick<RegisterOptions, 'lifetime'> {
    const prototype: Partial<AsyncDisposable & Disposable> = this.ctor?.prototype ?? {};
    const closes =
      typeof prototype[Symbol.asyncDispose] === 'function' ||
      typeof prototype[Symbol.dispose] === 'function';

    return closes ? { lifetime: 'singleton' } : {};
  }

  /** Read by a name that two copies of core share. */
  private isBuiltOn(base: string): boolean {
    return this.ctor?.prototype?.[Symbol.for(`fougere.${base}`)] === true;
  }

  private static isView(subject: AbstractCtor): subject is AbstractCtor & SchemaView {
    return anchorOf(subject) !== subject;
  }
}
