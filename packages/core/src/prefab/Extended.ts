import type { AbstractCtor } from '../Ctor.js';
import { anchorOf } from '../wire/anchorOf.js';

/**
 * A generic class and its type arguments, as values.
 * Ex: `CurrentUser extends Collect<User>` → `[Collect, User]`.
 */
export type Extended = readonly [AbstractCtor, ...AbstractCtor[]];

/** The one view a class is built on, which is then what it answers. */
export function viewIn([, ...args]: Extended): AbstractCtor | undefined {
  return args.length === 1 && anchorOf(args[0]!) !== args[0] ? args[0] : undefined;
}
