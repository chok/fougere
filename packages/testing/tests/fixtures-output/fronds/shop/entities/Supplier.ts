import { entity, text, writeOnly } from '@fougere/schema';

export default class Supplier extends entity({
  name: text({ min: 1 }),
  contract: writeOnly(text({ min: 1 })),
}) {}
