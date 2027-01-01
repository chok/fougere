import { BootError } from '../BootError.js';
import type { SchemaView } from '@fougere/schema';
import type { AbstractCtor, Ctor } from '../Ctor.js';
import type { Subject } from '../descriptor/Subject.js';
import { AppClass } from '../prefab/AppClass.js';
import { Key } from '../wire/Key.js';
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
    const { deps: written = [], extends: extended } = this.written;
    const asks = written.map((dependency) => Key.toDependency(dependency));
    const deps = asks.map((dependency) => Key.fromDependency(dependency));
    if (!extended) this.refuseAmbiguousStorages(deps);

    return { asks, deps, ...(extended ? { extends: extended } : {}) };
  }

  /** What a collector or a presenter is built on its base for: `User`, of `Collect<User>`. */
  subject(base: string): AbstractCtor {
    const [, subject] = this.written.extends ?? [];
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
    return new AppClass({ ctor: this.ctor, extends: this.written.extends }).view;
  }

  private refuseAmbiguousStorages(deps: readonly string[]): void {
    const { name } = this.ctor;
    const { entities: storages } = new AppClass({ ctor: this.ctor, deps });
    if (storages.length < 2) return;

    throw new BootError({
      code: 'repository-entities-unstated',
      subject: name,
      message: `${name} extends Repository and asks for ${storages.length} storages, so it must say which entities are its own: `
        + `{ ctor: ${name}, extends: [Repository, ${storages.join(', ')}], … }.`,
    });
  }
}
