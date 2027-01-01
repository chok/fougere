import type { AbstractCtor } from '../Ctor.js';

/**
 * A generic class and its type arguments, as values.
 * Ex: `CurrentUser extends Collect<User>` → `[Collect, User]`.
 */
export type Extended = readonly [AbstractCtor, ...AbstractCtor[]];
