import type { Primary } from '@fougere/schema';
import type Product from '../entities/Product.js';

export default class ProductHandler {
  async status(id: Primary<Product>): Promise<{ id: string; label: string }> {
    return { id, label: 'on sale' };
  }
}
