import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import { AppClass } from '../src/prefab/AppClass.js';
import { Present } from '../src/prefab/Present.js';
import { frond } from '../src/index.js';

class FakeEntity extends entity({ id: primary(), name: text() }) {}

class ProductPresenter extends Present<FakeEntity> {
  excerpt(products: any[]) {
    return products.map((p) => p.name.slice(0, 10));
  }

  isExpensive(products: any[]) {
    return products.map((p) => p.price > 100);
  }
}

describe('Presenter', () => {
  it('is registered under the entity it says it is built on', () => {
    const { presenters } = frond('shop', {
      presenters: [{ ctor: ProductPresenter, extends: [Present, FakeEntity] }],
    });

    expect(presenters[0]).toMatchObject({
      entityName: 'fakeEntity',
      ctor: ProductPresenter,
    });
  });

  it('lists computed field names (methods only, no constructor)', () => {
    const fields = new AppClass({ ctor: ProductPresenter }).fields;
    expect(fields).toContain('excerpt');
    expect(fields).toContain('isExpensive');
    expect(fields).not.toContain('constructor');
  });

  it('methods are callable on an instance', () => {
    const presenter = new ProductPresenter();
    expect(presenter.excerpt([{ name: 'Long Product Name' }])).toEqual(['Long Produ']);
    expect(presenter.isExpensive([{ price: 200 }, { price: 50 }])).toEqual([true, false]);
  });
});
