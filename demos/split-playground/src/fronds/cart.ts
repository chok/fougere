import type { Facade } from '@fougere/core';
import type PriceHandler from './pricing.ts';
import type ProductHandler from './catalog.ts';
import type PreferenceHandler from './preferences.ts';

/** Three neighbours by TYPE, and not a word about where any of them runs. */
export default class CartHandler {
  constructor(
    private priceFacade: Facade<PriceHandler>,
    private productFacade: Facade<ProductHandler>,
    private preferenceFacade: Facade<PreferenceHandler>,
  ) {}

  async checkout(): Promise<{ items: number; cents: number; currency: string }> {
    const products = await this.productFacade.list();
    const cents = await this.priceFacade.total();
    const { currency } = await this.preferenceFacade.current();

    return { items: products.length, cents, currency };
  }
}
