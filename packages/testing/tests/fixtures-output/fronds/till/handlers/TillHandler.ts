import type { Facade } from '@fougere/core';
import type ProductHandler from '../../shop/handlers/ProductHandler.js';

export default class TillHandler {
  constructor(private products: Facade<ProductHandler>) {}

  async total(): Promise<number> {
    const { items } = await this.products.listDiscounted();

    return items.reduce((sum, product) => sum + product.price, 0);
  }
}
