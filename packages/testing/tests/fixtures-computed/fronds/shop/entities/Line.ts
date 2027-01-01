import { entity, number, primary, text, writeOnly } from '@fougere/schema';

export default class Line extends entity({
  id: primary(),
  quantity: number(),
  cost: writeOnly(text()),
}) {}
