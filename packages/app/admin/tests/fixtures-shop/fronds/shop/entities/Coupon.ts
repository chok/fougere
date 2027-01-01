import { entity, number, primary, text } from '@fougere/schema';

export default class Coupon extends entity({
  id: primary(),
  code: text({ max: 20 }),
  percent: number({ min: 1, max: 100 }),
}) {}
