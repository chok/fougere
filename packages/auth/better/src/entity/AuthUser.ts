import {
  bool,
  created,
  entity,
  optional,
  primary,
  text,
  unique,
  updated,
} from '@fougere/schema';

class User extends entity({
  id: primary(),
  name: text(),
  email: unique(text()),
  emailVerified: bool(),
  image: optional(text()),
  createdAt: created(),
  updatedAt: updated(),
}) {}

export { User as AuthUser };
