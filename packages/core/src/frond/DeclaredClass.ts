import { BootError } from '../BootError.js';
import type { SchemaView } from '@fougere/schema';
import type { AbstractCtor, Ctor } from '../Ctor.js';
import type { Subject } from '../descriptor/Subject.js';
import { viewIn } from '../prefab/Extended.js';
import { isRepository, storagesAskedBy } from '../prefab/Repository.js';
import { keyOf, parsed } from '../wire/Dependency.js';
import type { Declared } from './Declared.js';
import type { DeclaredHandler } from './DeclaredHandler.js';
import type { DeclaredSubject } from './DeclaredSubject.js';

/** A class of a frond written by hand, alone or with what TypeScript erases of it. */
export class DeclaredClass<D extends Declared | DeclaredHandler | DeclaredSubject> {
  readonly ctor: Ctor;

  /** What is written beside the class — nothing when it is listed alone. */
  readonly written: Partial<Exclude<D, AbstractCtor>>;

  constructor(declared: D) {
    this.ctor = (typeof declared === 'function' ? declared : declared.ctor) as Ctor;
    this.written = (typeof declared === 'function' ? {} : declared) as Partial<Exclude<D, AbstractCtor>>;
  }

  /** What it asks for and what it extends; a repository asking for several storages says which are its own. */
  asked(): Pick<Subject, 'asks' | 'deps' | 'extends'> {
    const { deps: written = [], extends: extended } = this.written as Partial<DeclaredSubject>;
    const asks = written.map(parsed);
    const deps = asks.map(keyOf);
    if (!extended) this.refuseAmbiguousStorages(deps);

    return { asks, deps, ...(extended ? { extends: extended } : {}) };
  }

  /** What a collector or a presenter is built on its base for: `User`, of `Collect<User>`. */
  subject(base: string): AbstractCtor {
    const [, subject] = (this.written as Partial<DeclaredSubject>).extends ?? [];
    if (subject) return subject;
    const { name } = this.ctor;

    throw new BootError({
      code: 'extends-unstated',
      subject: name,
      message: `${name} extends ${base}, and TypeScript erases for what: { ctor: ${name}, extends: [${base}, …] }.`,
    });
  }

  /** The view its base serves, which is then what it answers. */
  view(): SchemaView | undefined {
    const { extends: extended } = this.written as Partial<DeclaredSubject>;

    return extended && viewIn(extended) as SchemaView | undefined;
  }

  private refuseAmbiguousStorages(deps: readonly string[]): void {
    const { name } = this.ctor;
    const storages = isRepository(this.ctor) ? storagesAskedBy([...deps]) : [];
    if (storages.length < 2) return;

    throw new BootError({
      code: 'repository-entities-unstated',
      subject: name,
      message: `${name} extends Repository and asks for ${storages.length} storages, so it must say which entities are its own: `
        + `{ ctor: ${name}, extends: [Repository, ${storages.join(', ')}], … }.`,
    });
  }
}
