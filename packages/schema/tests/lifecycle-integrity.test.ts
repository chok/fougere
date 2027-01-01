/**
 * Two hazards a centralized realization creates, and where each is closed.
 *
 * Raised in review by Codex, verified here. One was reachable through the ordinary
 * vocabulary and is fixed at the write; the other is an authoring mistake and is fixed
 * at the declaration, because a static value against a static shape has a static answer.
 */
import { describe, it, expect } from 'vitest';
import {
  RowLifecycle,
  created,
  entity,
  list,
  number,
  primary,
  text,
  updated,
} from '../src/index.js';

class Doc extends entity({
  id: primary(),
  title: text(),
  createdAt: created(),
  updatedAt: updated(),
}) {}

describe('a stamp is one instant, but never one object', () => {
  it('gives each field its own Date', () => {
    const row = new RowLifecycle(Doc.getFields()).create({ title: 'x' });
    const created = row.createdAt as Date;
    const updatedAt = row.updatedAt as Date;

    // Same instant: two stamps from one write must not disagree.
    expect(created.getTime()).toBe(updatedAt.getTime());
    // Different objects: `created()` is immutable, and moving `updatedAt` used to move it.
    // Invisible where a storage serializes on write (SQL), lasting where it does not.
    expect(created).not.toBe(updatedAt);

    updatedAt.setFullYear(2000);
    expect(created.getFullYear()).not.toBe(2000);
  });

  it('gives each ROW its own Date', () => {
    const a = new RowLifecycle(Doc.getFields()).create({ title: 'a' }).createdAt as Date;
    const b = new RowLifecycle(Doc.getFields()).create({ title: 'b' }).createdAt as Date;
    expect(a).not.toBe(b);
  });

  it('does the same on update', () => {
    const first = new RowLifecycle(Doc.getFields()).update({}).updatedAt as Date;
    const second = new RowLifecycle(Doc.getFields()).update({}).updatedAt as Date;
    expect(first).not.toBe(second);
  });
});

describe('a declared default is never one object either', () => {
  class Tagged extends entity({
    id: primary(),
    tags: list(text()).with({ lifecycle: { create: { value: [] } } }),
  }) {}

  it('gives each ROW its own array', () => {
    const a = new RowLifecycle(Tagged.getFields()).create({}).tags as string[];
    const b = new RowLifecycle(Tagged.getFields()).create({}).tags as string[];

    a.push('moved');

    expect(b).toEqual([]);
    expect(new RowLifecycle(Tagged.getFields()).create({}).tags).toEqual([]);
  });
});

describe('a declared default is validated once, where it is written', () => {
  it('refuses a default its own shape refuses', () => {
    // `RowLifecycle` writes this into every row without passing the client validator — which
    // is right, the validator answers for what a CALLER sent. So the value is validated here,
    // at the declaration, instead of on every write for the rest of the app's life.
    expect(() =>
      entity({ id: primary(), code: text({ min: 5, default: 'ab' }) }),
    ).toThrow(/the default "ab" is not valid/);

    expect(() => entity({ id: primary(), qty: number({ min: 0, default: -1 }) })).toThrow(
      /the default -1 is not valid/,
    );
  });

  it('accepts a default that satisfies it', () => {
    expect(() =>
      entity({ id: primary(), code: text({ min: 2, default: 'ab' }) }),
    ).not.toThrow();
  });

  it("a value the caller supplies is still the caller's to be validated elsewhere", () => {
    // The declaration guard says nothing about inputs: an illegal `title` is the
    // façade's business, and stays so.
    expect(new RowLifecycle(Doc.getFields()).create({ title: '' }).title).toBe('');
  });
});
