/**
 * The lifecycle axis, realized once for every storage.
 *
 * Before this, each adapter re-derived the rule and they drifted. Measured on one
 * entity, `oneOf('draft','published',{ default:'draft' })`: SQLite answered `'draft'`
 * (its DDL emits a column DEFAULT), MongoDB answered `undefined`, and the Nuxt module's
 * in-memory store answered `undefined` too — it ignored the entity entirely.
 *
 * These tests are what a storage adapter no longer has to write.
 */
import { describe, it, expect } from 'vitest';
import {
  RowLifecycle,
  created,
  date,
  entity,
  Generators,
  number,
  oneOf,
  optional,
  primary,
  text,
  updated,
} from '../src/index.js';

class Product extends entity({
  id: primary(),
  sku: text({ min: 3 }),
  status: oneOf('draft', 'published', { default: 'draft' }),
  stock: number({ default: 0 }),
  createdAt: created(),
  updatedAt: updated(),
  archivedAt: optional(date()),
}) {}

const fields = Product.getFields();

describe('RowLifecycle.create — what the system writes at creation', () => {
  it('fills the three rules and leaves the rest alone', () => {
    const row = new RowLifecycle(fields).create({ sku: 'ABC-123' });

    expect(row.id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    ); // { generate }
    expect(row.status).toBe('draft'); // { value } — the one only SQL kept
    expect(row.stock).toBe(0); // a falsy default is still a default
    expect(row.createdAt).toBeInstanceOf(Date); // 'now'
    expect(row.sku).toBe('ABC-123');
    // `optional()` says the system writes nothing — absence stays absence.
    expect('archivedAt' in row).toBe(false);
  });

  it('never overwrites what the caller supplied, null included', () => {
    const row = new RowLifecycle(fields).create({
      sku: 'A',
      id: 'chosen',
      status: 'published',
      archivedAt: null,
    });

    expect(row.id).toBe('chosen');
    expect(row.status).toBe('published');
    // Presence is the test, not truthiness: an explicit null is a decision.
    expect(row.archivedAt).toBeNull();
  });

  it('stamps one instant, not one per field', () => {
    const row = new RowLifecycle(fields).create({ sku: 'A' });
    expect((row.createdAt as Date).getTime()).toBe((row.updatedAt as Date).getTime());
  });

  it('hands back a Date, the value the field declares — not its wire form', () => {
    // The storage converts if its driver needs something else (`schema-sql/values.ts`).
    // Stamping an ISO string here would leak the wire form into the domain, and a
    // handler reading `row.createdAt.getFullYear()` would break on one storage only.
    expect(new RowLifecycle(fields).create({ sku: 'A' }).createdAt).toBeInstanceOf(Date);
  });

  it('refuses an unknown generator instead of inventing a value', () => {
    class Odd extends entity({ id: primary({ generate: 'snowflake' }) }) {}
    expect(() => new RowLifecycle(Odd.getFields()).create({})).toThrow(
      /Unknown generator 'snowflake'/,
    );
  });

  it('a registered generator now reaches every storage, not just the one that knew it', () => {
    Generators.register('sequential', () => 'seq-1');
    class Ticket extends entity({ id: primary({ generate: 'sequential' }) }) {}
    expect(new RowLifecycle(Ticket.getFields()).create({}).id).toBe('seq-1');
  });
});

describe('RowLifecycle.update — what the system writes at every write', () => {
  it('stamps `update: now` and touches nothing else', () => {
    const patch = new RowLifecycle(fields).update({ sku: 'NEW' });

    expect(patch.updatedAt).toBeInstanceOf(Date);
    expect(patch.sku).toBe('NEW');
    // A creation stamp is not re-written, and no default is re-applied on a patch.
    expect('createdAt' in patch).toBe(false);
    expect('status' in patch).toBe(false);
    expect('id' in patch).toBe(false);
  });

  it('accepts a supplied stamp, same rule as create', () => {
    const when = new Date('2020-01-01');
    expect(new RowLifecycle(fields).update({ updatedAt: when }).updatedAt).toBe(when);
  });

  it("does not validator — refusing an immutable field is the façade's job", () => {
    // `update: 'forbidden'` is enforced by `validateFields` in patch mode. A storage
    // realizes; it never refuses. Both sentences have to stay true for the split to
    // mean anything.
    expect(
      new RowLifecycle(fields).update({ createdAt: new Date('2020-01-01') }).createdAt,
    ).toEqual(new Date('2020-01-01'));
  });
});

describe('a value given as undefined', () => {
  it('is filled like one left out', () => {
    const { fields } = {
      fields: entity({ id: primary(), at: created(), seen: updated() }).getFields(),
    };
    const row = new RowLifecycle(fields).create({ id: undefined, at: undefined });

    expect(row.id).toEqual(expect.any(String));
    expect(row.at).toBeInstanceOf(Date);
    expect(new RowLifecycle(fields).update({ seen: undefined }).seen).toBeInstanceOf(
      Date,
    );
  });
});
