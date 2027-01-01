import { entity, primary, ref } from '@fougere/schema';
import Customer from './Customer.js';

export default class Order extends entity({
  id: primary(),
  customerId: ref(() => Customer),
}) {}
