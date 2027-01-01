import type { SchemaView } from '../SchemaView.js';
import { InputRefusal } from '../lib/InputRefusal.js';
import { FieldCases } from './FieldCases.js';
import type { ValidationCase } from './ValidationCase.js';

/**
 * The inputs an entity must accept or refuse, for a test to try.
 * Ex: `Cases.fromSchema(Post, { title: 'Hi' })`.
 */
export class Cases {
  private constructor(readonly all: readonly ValidationCase[]) {}

  static fromSchema(schema: SchemaView, validRow: Record<string, unknown>): Cases {
    return new Cases([
      { why: 'a valid input', input: validRow, patch: false, expect: 'accept' },
      {
        why: 'a key outside the contract',
        input: { ...validRow, __unknown__: 'x' },
        patch: false,
        expect: { reject: '__unknown__' },
      },
      {
        why: 'not an object at all',
        input: 'a string',
        patch: false,
        expect: { reject: '.' },
      },
      ...Object.entries(schema.getFields()).flatMap(([name, field]) =>
        new FieldCases(name, field, validRow).all(),
      ),
    ]);
  }

  static holds(
    expected: ValidationCase['expect'],
    result: { success: boolean; errors?: { path: readonly string[] }[] },
  ): boolean {
    if (expected === 'accept') return result.success;

    return (
      !result.success &&
      (result.errors ?? []).some(({ path: [field = '.'] }) => field === expected.reject)
    );
  }

  static get refusals(): string[] {
    return Object.values(InputRefusal);
  }

  [Symbol.iterator](): Iterator<ValidationCase> {
    return this.all[Symbol.iterator]();
  }
}
