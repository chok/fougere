import type { AuthUser } from './entity/AuthUser.js';

/**
 * Sends what the auth has to tell a person. Extend it and hand it to `betterAuth({ mailer })`; without one, a forgotten password cannot be reset.
 *
 * Documented: [authentication](https://fougere.dev/docs/access/authentication#reset-a-forgotten-password).
 */
export abstract class AuthMailer {
  /** `url` is where the person writes a new password; it works once, for an hour. */
  abstract resetPassword(user: InstanceType<typeof AuthUser>, url: string): Promise<void>;
}
