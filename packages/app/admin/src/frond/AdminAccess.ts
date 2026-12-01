import type { InvocationContext } from '@fougere/core';

/**
 * Who may read what the admin shows of the system — answered by the frond that extends the admin's.
 * Ex: `class StaffOnly extends AdminAccess`, reading `call.state.user`, in `fronds/admin/services/`.
 */
export abstract class AdminAccess {
  /** Throws when the caller may not. */
  abstract check(call: InvocationContext): Promise<void>;
}
