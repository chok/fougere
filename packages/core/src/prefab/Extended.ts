import type { AbstractCtor } from '../Ctor.js';

/**
 * A generic class and its type arguments, as values.
 * Ex: `CurrentUser extends Collect<User>` → `[Collect, User]`.
 */
export type Extended = readonly [AbstractCtor, ...AbstractCtor[]];

/** A class an entity, or a view cut from one, is. */
type Derived = AbstractCtor & { derivation?: { anchor: AbstractCtor }; anchored?: boolean };

/** Where the rows of an entity are: its own, or for a view those of the entity it is cut from. */
export function anchorOf(entity: AbstractCtor): AbstractCtor {
  const { derivation, anchored } = entity as Derived;

  return derivation && !anchored ? derivation.anchor : entity;
}

/** The one view a class is built on, which is then what it answers. */
export function viewIn([, ...args]: Extended): AbstractCtor | undefined {
  return args.length === 1 && anchorOf(args[0]!) !== args[0] ? args[0] : undefined;
}
