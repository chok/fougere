import { Crud } from '@fougere/core';
import type Customer from '../entities/Customer.js';

export default class CustomerHandler extends Crud<Customer> {
  async greet(): Promise<string> {
    return 'goodbye';
  }
}
