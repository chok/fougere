import type { InvocationContext } from '@fougere/core';
import type { Admin } from './Admin.js';
import type { AdminSession } from './AdminSession.js';

/** The one operation the panel asks before any other: may this caller enter, and what does it show. */
export class AdminHandler {
  constructor(private admin: Admin) {}

  async open(call: InvocationContext): Promise<AdminSession> {
    await this.admin.check(call);

    const { title, surface, resources } = this.admin;
    const user = call.state.user as AdminSession['user'];

    return {
      title,
      resources,
      ...(surface && { surface }),
      ...(user && { user: { name: user.name, email: user.email } }),
    };
  }
}
