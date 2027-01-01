import {
  date,
  immutable,
  InputValidator,
  number,
  oneOf,
  optional,
  readOnly,
  text,
  updated,
  entity,
} from '../src/index.js';
import { describe, it, expect } from 'vitest';

// Locks the 5 tricky paths of the native validator (no zod underneath anymore).
describe('validation — edge cases', () => {
  it('coerces a date-string to a Date in the output', () => {
    const r = new InputValidator({ when: date() }).validate({
      when: '2026-05-29T10:00:00Z',
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.when).toBeInstanceOf(Date);
  });

  it('rejects an invalid date-string', () => {
    expect(
      new InputValidator({ when: date() }).validate({ when: 'not-a-date' }).success,
    ).toBe(false);
  });

  it('passes a Date instance through unchanged', () => {
    const d = new Date();
    const r = new InputValidator({ when: date() }).validate({ when: d });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.when).toBe(d);
  });

  it('rejects NaN for a number field', () => {
    expect(new InputValidator({ n: number() }).validate({ n: NaN }).success).toBe(false);
  });

  it('rejects a non-integer when integer is required', () => {
    const validator = new InputValidator({ n: number({ integer: true }) });
    expect(validator.validate({ n: 1.5 }).success).toBe(false);
    expect(validator.validate({ n: 2 }).success).toBe(true);
  });

  it('treats empty string as present (fails min, passes without min)', () => {
    expect(new InputValidator({ t: text({ min: 1 }) }).validate({ t: '' }).success).toBe(
      false,
    );
    expect(new InputValidator({ t: text() }).validate({ t: '' }).success).toBe(true);
  });

  it('nullable+optional: absent is omitted (not nulled), explicit null and value both pass', () => {
    const fields = { t: optional(text()) };
    const validator = new InputValidator(fields);
    const absent = validator.validate({});
    expect(absent.success).toBe(true);
    if (absent.success) expect('t' in absent.data).toBe(false); // absence ≈ null: omitted, DB defaults it
    expect(validator.validate({ t: null }).success).toBe(true); // explicit null still allowed
    expect(validator.validate({ t: 'x' }).success).toBe(true);
  });

  it('updated(): absence is legal in create and patch — storage stamps, not validation', () => {
    const fields = { title: text(), updatedAt: updated() };
    const create = new InputValidator(fields).validate({ title: 'x' });
    expect(create.success).toBe(true);
    if (create.success) expect('updatedAt' in create.data).toBe(false);
    const patch = new InputValidator(fields, { patch: true }).validate({ title: 'x' });
    expect(patch.success).toBe(true);
    if (patch.success) expect('updatedAt' in patch.data).toBe(false);
  });

  it("immutable(): re-supplied in a patch → 'Immutable'; create accepts; absent patch untouched", () => {
    const fields = { slug: immutable(text()), title: text() };
    expect(new InputValidator(fields).validate({ slug: 'a', title: 'x' }).success).toBe(
      true,
    ); // create
    const validator = new InputValidator(fields, { patch: true });
    const patch = validator.validate({ slug: 'b' });
    expect(patch.success).toBe(false);
    if (!patch.success)
      expect(patch.errors[0]).toEqual({ path: ['slug'], message: 'Immutable' });
    expect(validator.validate({ title: 'y' }).success).toBe(true);
  });

  it('nullable field with a default: the default rule survives optional() (order fixed)', () => {
    const fields = { t: optional(text({ default: 'draft' })) };
    // The rule kept is the default, not 'optional' — storage will fill 'draft',
    // not leave null. Validation itself only validates: absent is legal, omitted.
    expect(fields.t.lifecycle?.create).toEqual({ value: 'draft' });
    const absent = new InputValidator(fields).validate({});
    expect(absent.success).toBe(true);
    if (absent.success) expect('t' in absent.data).toBe(false);
  });

  it('oneOf with a default — same option as text/number/bool, same lifecycle rule', () => {
    const fields = { status: oneOf('draft', 'published', { default: 'draft' }) };
    expect(fields.status.lifecycle?.create).toEqual({ value: 'draft' });
    const validator = new InputValidator(fields);
    expect(validator.validate({}).success).toBe(true);
    expect(validator.validate({ status: 'published' }).success).toBe(true);
    expect(validator.validate({ status: 'archived' }).success).toBe(false);
  });

  it('readOnly(oneOf) — a server-owned enum: supplied in create or patch is an error', () => {
    const fields = {
      status: readOnly(oneOf('draft', 'published', { default: 'draft' })),
    };
    expect(new InputValidator(fields).validate({}).success).toBe(true);
    const create = new InputValidator(fields).validate({ status: 'published' });
    expect(create.success).toBe(false);
    const patch = new InputValidator(fields, { patch: true }).validate({
      status: 'published',
    });
    expect(patch.success).toBe(false);
  });

  it("unknown key → 'Unknown field' — refused, never stripped, create and patch alike", () => {
    const fields = { title: text() };
    const createValidator = new InputValidator(fields);
    const create = createValidator.validate({ title: 'x', status: 'published' });
    expect(create.success).toBe(false);
    if (!create.success)
      expect(create.errors[0]).toEqual({ path: ['status'], message: 'Unknown field' });
    const patch = new InputValidator(fields, { patch: true }).validate({ titel: 'typo' });
    expect(patch.success).toBe(false);
    if (!patch.success)
      expect(patch.errors[0]).toEqual({ path: ['titel'], message: 'Unknown field' });
    expect(createValidator.validate({ title: 'x' }).success).toBe(true);
  });

  it('a key the prototype answers is a stranger like any other', () => {
    const fields = { title: text() };
    for (const key of ['constructor', 'toString', '__proto__']) {
      const result = new InputValidator(fields).validate({ title: 'x', [key]: 'x' });
      expect(result.success).toBe(false);
      if (!result.success)
        expect(result.errors[0]).toEqual({ path: [key], message: 'Unknown field' });
    }
  });
});

describe('a list where a row is expected', () => {
  it('is no object, an empty one included', () => {
    const Note = entity({ label: optional(text()) });

    for (const input of [[], [{ label: 'a' }]]) {
      expect(Note.validate(input)).toEqual({
        success: false,
        errors: [{ path: [], message: 'Expected an object' }],
      });
    }
  });
});
