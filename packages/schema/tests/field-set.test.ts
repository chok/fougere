import { describe, expect, it } from 'vitest';
import { entity, FieldSet, primary, text } from '../src/index.js';

describe('FieldSet', () => {
  it('answers the primary field and keeps absence explicit', () => {
    expect(new FieldSet({ id: primary(), title: text() }).primary).toBe('id');
    expect(new FieldSet({ title: text() }).primary).toBeUndefined();
  });

  it('refuses two primary fields and names both', () => {
    expect(() => new FieldSet({ id: primary(), externalId: primary() }).primary).toThrow(
      /'id' and 'externalId' are both primary\(\)/,
    );
  });

  it('refuses a second primary as the entity is written, and as one is added', () => {
    expect(() => entity({ userId: primary(), groupId: primary() })).toThrow(
      /'userId' and 'groupId' are both primary\(\).*unique: \[\['userId', 'groupId'\]\]/,
    );
    expect(() => entity({ id: primary() }).extend({ code: primary() })).toThrow(
      /'id' and 'code' are both primary/,
    );
  });

  it('lets an extension write its own key in place of the one it had', () => {
    expect(
      new FieldSet(
        entity({ id: primary() })
          .extend({ id: primary(text()) })
          .getFields(),
      ).primary,
    ).toBe('id');
  });

  it('leaves a composite group to the schema, which is what it constrains', () => {
    class Account extends entity(
      { tenant: text(), email: text() },
      { unique: [['tenant', 'email']] },
    ) {}

    expect(Account.getUnique()).toEqual([['tenant', 'email']]);
    expect(entity({ email: text() }).getUnique()).toEqual([]);
  });
});
