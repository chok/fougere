import { entity, many, primary, text, type Entity } from '@fougere/schema';
import Order from './Order.js';

export default class Customer extends entity({
  id: primary(),
  name: text(),
  orders: many((): Entity => Order),
}) {}
