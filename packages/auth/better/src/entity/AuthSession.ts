import {
  created,
  date,
  entity,
  optional,
  primary,
  ref,
  text,
  unique,
  updated,
  type Entity,
  type SchemaView,
} from '@fougere/schema';

/** The sessions of the user an app names, and of no other. */
export function sessionOf(User: Entity): SchemaView {
  return class Session extends entity({
    id: primary(),
    userId: ref(User),
    token: unique(text()),
    expiresAt: date(),
    ipAddress: optional(text()),
    userAgent: optional(text()),
    createdAt: created(),
    updatedAt: updated(),
  }) {};
}
