import {
  created,
  date,
  entity,
  optional,
  primary,
  ref,
  text,
  updated,
  type Entity,
  type SchemaView,
} from '@fougere/schema';

/** The ways the user an app names signs in: a password, or one account at a provider. */
export function accountOf(User: Entity): SchemaView {
  return class Account extends entity(
    {
      id: primary(),
      accountId: text(),
      providerId: text(),
      userId: ref(User),
      accessToken: optional(text()),
      refreshToken: optional(text()),
      idToken: optional(text()),
      accessTokenExpiresAt: optional(date()),
      refreshTokenExpiresAt: optional(date()),
      scope: optional(text()),
      password: optional(text()),
      createdAt: created(),
      updatedAt: updated(),
    },
    { index: [['providerId', 'accountId']] },
  ) {};
}
