import { created, entity, json, number, optional, primary, text } from '@fougere/schema';
import Supplier from './Supplier.js';

export default class Product extends entity({
  id: primary(),
  title: text({ min: 1 }),
  price: number({ min: 0 }),
  supplier: optional(json(Supplier)),
  addedAt: created(),
}) {}
