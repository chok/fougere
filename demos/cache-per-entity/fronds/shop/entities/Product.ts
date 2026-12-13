import { entity, number, primary, text } from '@fougere/schema';

export default class Product extends entity({
  id: primary(),
  label: text({ min: 1 }),
  cents: number({ integer: true, min: 0 }),
}) {}
