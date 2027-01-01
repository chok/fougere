import { describe, it, expect } from 'vitest';
import type { FrondEntries } from '../src/config/FrondEntries.js';
import { FrondKey } from '../src/config/FrondKey.js';
import { FrondSettings } from '../src/config/FrondSettings.js';

describe('FrondKey', () => {
  it('tells a module specifier from a frond name', () => {
    expect(new FrondKey('@fougere/log').isModule()).toBe(true);
    expect(new FrondKey('./fronds/audit.js').isModule()).toBe(true);
    expect(new FrondKey('acme/audit').isModule()).toBe(true);
    expect(new FrondKey('shop').isModule()).toBe(false);
    expect(new FrondKey('log').isModule()).toBe(false);
  });
});

describe('FrondSettings', () => {
  it('reads the cases off the shape of an entry', () => {
    expect(
      new FrondSettings({
        billing: {},
        cart: { extends: 'billing' },
        '@fougere/log': { options: './lines.jsonl' },
      }).all,
    ).toEqual([
      { key: 'billing', path: 'billing' },
      { key: '@fougere/log', path: '@fougere/log', value: './lines.jsonl' },
      { key: 'cart', path: 'billing.cart', extends: 'billing' },
    ]);
  });

  it('refuses an address written as the entry, naming the file that places a frond', () => {
    const entries = { blog: 'http://localhost:4100' } as unknown as FrondEntries;

    expect(() => new FrondSettings(entries).all).toThrow(
      "The entry 'blog' is a string. Where a frond answers is written under processes:.",
    );
  });

  it('refuses a string under a module key too, naming options', () => {
    const entries = { '@fougere/log': './lines.jsonl' } as unknown as FrondEntries;

    expect(() => new FrondSettings(entries).all).toThrow(
      "Write '@fougere/log': { options: './lines.jsonl' }.",
    );
  });

  it('answers a frond before the ones inheriting from it, whatever the order written', () => {
    const fronds = new FrondSettings({
      cart: { extends: 'billing' },
      billing: {},
      invoice: { extends: 'billing' },
    }).all;

    expect(fronds.map((one) => one.key)).toEqual(['billing', 'cart', 'invoice']);
  });

  it('answers nothing for a config that states nothing', () => {
    expect(new FrondSettings(undefined).all).toEqual([]);
  });
});

describe('FrondSettings.loaded', () => {
  const project = [{ name: 'shop' }, { name: 'cart' }, { name: 'blog' }];
  const entries = { shop: {}, cart: { extends: 'shop' }, blog: {} };

  it('loads the frond a child extends beside it, since the child takes its code', () => {
    expect(
      new FrondSettings(entries).loaded(project, ['cart']).map((frond) => frond.name),
    ).toEqual(['shop', 'cart']);
  });

  it('loads every frond when the process is the app', () => {
    expect(new FrondSettings(entries).loaded(project, undefined)).toHaveLength(3);
  });

  it('refuses a name the project has no frond for, naming the ones it has', () => {
    expect(() => new FrondSettings(entries).loaded(project, ['blgo'])).toThrow(
      "This process runs 'blgo', which the project has no frond for. It has 'shop', 'cart', 'blog'.",
    );
  });
});
