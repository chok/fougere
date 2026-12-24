import { entity, optional, primary, text, writeOnly } from '@fougere/schema';

/** Its key is a code, not an `id`. */
export default class Ticket extends entity({
  code: primary(),
  subject: text({ max: 120 }),
  message: text({ max: 5000 }),
  internalNote: optional(writeOnly(text({ description: 'For the team.' }))),
}) {}
