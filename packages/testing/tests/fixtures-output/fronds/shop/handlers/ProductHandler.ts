import { Crud, type Page, type Repository } from '@fougere/core';
import type { Primary } from '@fougere/schema';
import type Product from '../entities/Product.js';

export default class ProductHandler extends Crud<Product> {
  constructor(private products: Repository<Product>) {
    super(products);
  }

  async findDiscounted(id: Primary<Product>): Promise<Product | null> {
    const product = await this.products.findById(id);

    return product ? { ...product, price: product.price - 50 } : null;
  }

  async listDiscounted(): Promise<Page<Product>> {
    const products = await this.products.list();

    return {
      items: products.map((product) => ({ ...product, price: product.price - 50 })),
    };
  }

  async listUnnamed(): Promise<Product[]> {
    const products = await this.products.list();

    return products.map((product) => ({
      ...product,
      supplier: { name: '', contract: 'c' },
    }));
  }
}
