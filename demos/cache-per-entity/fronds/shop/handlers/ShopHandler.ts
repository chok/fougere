import type { Repository } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import type Cache from '@fronds/shared/services/Cache.js';
import Customer from '../entities/Customer.js';
import Product from '../entities/Product.js';

/** Asks for two caches, and gets two: `Cache<Product>` reads products, `Cache<Customer>` customers. */
export default class ShopHandler {
  constructor(
    private products: Cache<Product>,
    private customers: Cache<Customer>,
    private stock: Repository<Product>,
    private accounts: Repository<Customer>,
  ) {}

  async addProduct(product: Product): Promise<Product> {
    return this.stock.create(product);
  }
  async addCustomer(customer: Customer): Promise<Customer> {
    return this.accounts.create(customer);
  }

  async findProduct(id: Primary<Product>): Promise<Product | undefined> {
    return this.products.get(id);
  }
  async findCustomer(id: Primary<Customer>): Promise<Customer | undefined> {
    return this.customers.get(id);
  }

  /** How many reads each cache answered without asking the repository. */
  async countServed(): Promise<{ products: number; customers: number }> {
    return { products: this.products.served, customers: this.customers.served };
  }
}
