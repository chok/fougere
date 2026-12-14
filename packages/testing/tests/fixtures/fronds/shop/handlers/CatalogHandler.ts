import { Crud } from '@fougere/core';
import type Article from '../../press/entities/Article.js';
import type Product from '../entities/Product.js';

export default class CatalogHandler extends Crud<Product> {
  review(input: Article): boolean {
    return input.status === 'published';
  }

  preview(input: { status: 'visible' | 'hidden' }): boolean {
    return input.status === 'visible';
  }
}
