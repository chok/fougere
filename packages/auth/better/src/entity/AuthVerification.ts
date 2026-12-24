import { created, date, entity, indexed, primary, text, updated } from '@fougere/schema';

class Verification extends entity({
  id: primary(),
  identifier: indexed(text()),
  value: text(),
  expiresAt: date(),
  createdAt: created(),
  updatedAt: updated(),
}) {}

export { Verification as AuthVerification };
