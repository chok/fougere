import { Present, frond } from '../../src/index.js';
import { input, op } from '../contract.js';
import Product from './fronds/catalog/entities/Product.js';
import ProductHandler from './fronds/catalog/handlers/ProductHandler.js';
import ProductPresenter from './fronds/catalog/services/ProductPresenter.js';

export default [
  frond('catalog', {
    entities: [Product],
    presenters: [{ ctor: ProductPresenter, extends: [Present, Product] }],
    handlers: [
      {
        ctor: ProductHandler,
        operations: {
          create: op({
            args: [input()],
            input: Product,
            output: Product,
            cardinality: 'one',
          }),
        },
      },
    ],
  }),
];
