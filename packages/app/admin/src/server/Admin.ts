import type { InvocationContext } from '@fougere/core';
import type { ResourceSettings } from '../resource/ResourceSettings.js';

/**
 * The project's admin: who may enter, what it is called, and the words it changes.
 * Ex: `class ShopAdmin extends Admin`, in `fronds/admin/services/`.
 *
 * Documented: [an admin panel](https://fougere.dev/docs/serve/admin).
 */
export abstract class Admin {
  /** What its header says. */
  title = 'Admin';

  /** The surface its screens call, the default operations when absent. */
  surface?: string;

  /** What the screens of a resource say otherwise than the code does, by address. */
  resources: Record<string, ResourceSettings> = {};

  /** Throws when the caller may not enter; `state.user` is who signed in. */
  abstract check(call: InvocationContext): Promise<void> | void;
}
