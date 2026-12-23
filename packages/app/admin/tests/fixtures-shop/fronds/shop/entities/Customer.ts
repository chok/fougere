import { bool, created, email, entity, optional, primary, text } from '@fougere/schema';

export default class Customer extends entity({
  id: primary(),
  name: text({ max: 80 }),
  email: email(),
  phone: optional(text({ max: 30 })),
  vip: bool({ default: false, description: 'Served before the others.' }),
  createdAt: created(),
}) {}
