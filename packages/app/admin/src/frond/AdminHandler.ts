import type { InvocationContext } from '@fougere/core';
import type { AdminAccess } from './AdminAccess.js';
import type { AdminTopology } from './AdminTopology.js';

/** What the admin pages read of the system, once the caller is let in. */
export class AdminHandler {
  constructor(private access: AdminAccess, private current: () => AdminTopology) {}

  async readTopology(call: InvocationContext): Promise<AdminTopology> {
    await this.access.check(call);

    return this.current();
  }
}
