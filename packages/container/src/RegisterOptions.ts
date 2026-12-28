export interface RegisterOptions {
  /** `'singleton'` builds once per scope, `'transient'`, the default, at each `resolve`. */
  lifetime?: 'singleton' | 'transient';

  /**
   * The type names of the constructor's parameters, in order.
   * Ex: `constructor(users: UserRepository, log: Logger)` → `['UserRepository', 'Logger']`.
   */
  deps?: string[];

  /** Registers it even when this scope already has the name. */
  force?: boolean;
}
