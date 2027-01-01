import { frond } from '@fougere/core';
import CartHandler from './fronds/cart.ts';
import PriceHandler from './fronds/pricing.ts';
import ProductHandler from './fronds/catalog.ts';
import PreferenceHandler, { Preference } from './fronds/preferences.ts';

const query = { cardinality: 'none' as const, binding: [] };

export const fronds = {
  cart: frond('cart', {
    handlers: [
      {
        ctor: CartHandler,
        deps: [
          'Facade<PriceHandler>',
          'Facade<ProductHandler>',
          'Facade<PreferenceHandler>',
        ],
        operations: { checkout: query },
      },
    ],
  }),
  pricing: frond('pricing', {
    handlers: [{ ctor: PriceHandler, operations: { total: query } }],
    operationsOverrides: { 'price.total': { kind: 'query' } },
  }),
  preferences: frond('preferences', {
    entities: [Preference],
    handlers: [
      {
        ctor: PreferenceHandler,
        deps: ['Storage<Preference>'],
        operations: {
          current: query,
          choose: {
            cardinality: 'none' as const,
            binding: [
              {
                name: 'currency',
                source: { kind: 'param' as const, name: 'currency' },
                optional: false,
              },
            ],
          },
        },
      },
    ],
    operationsOverrides: { 'preference.current': { kind: 'query' } },
  }),
  catalog: frond('catalog', {
    handlers: [{ ctor: ProductHandler, operations: { list: query } }],
    operationsOverrides: { 'product.list': { kind: 'query' } },
  }),
};
