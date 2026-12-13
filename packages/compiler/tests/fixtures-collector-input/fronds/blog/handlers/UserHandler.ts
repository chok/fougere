import type { Create } from '@fougere/schema';
import type User from '../entities/User.js';

/** `User` is collected, and `Create<User>` is still the body. */
export default class UserHandler {
  async register(input: Create<User>): Promise<User> {
    return { id: 'u-2', ...input } as User;
  }
}
