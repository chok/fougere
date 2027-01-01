import { Key } from '../src/wire/Key.js';
import { describe, it, expect } from 'vitest';
import { Collect } from '../src/prefab/Collect.js';
import { frond } from '../src/index.js';

/** No fields, no `getFields` — what a per-call value looks like. */
class Ability {
  can(_action: string, _subject: unknown): boolean {
    return false;
  }
}

describe('Collector', () => {
  class AbilityCollector extends Collect<Ability> {
    async collect() {
      return new Ability();
    }
  }

  it('collects a class that carries no schema', () => {
    const { collectors } = frond('shop', {
      collectors: [{ ctor: AbilityCollector, extends: [Collect, Ability] }],
    });

    expect(collectors[0]).toMatchObject({
      typeName: 'ability',
      ctor: AbilityCollector,
      extends: [Collect, Ability],
    });
  });

  it('refuses one written by hand that does not say what it collects', () => {
    expect(() => frond('shop', { collectors: [AbilityCollector] })).toThrow(
      /ctor: AbilityCollector, extends: \[Collect, …\]/,
    );
  });

  it('keys it by the type name, like any other', () => {
    expect(Key.collect('ability')).toBe('Collect<Ability>');
    expect(Key.collect('authorUser')).toBe('Collect<AuthorUser>');
  });
});
