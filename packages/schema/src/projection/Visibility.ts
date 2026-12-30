import { Boundary } from '../axis/boundary/Boundary.js';
import { RowBoundary } from '../axis/boundary/RowBoundary.js';
import { Role } from '../axis/role/Role.js';
import type { Fields } from '../field/Fields.js';

export class Visibility {
  private constructor(private readonly fields: Fields) {}

  static of(fields: Fields): Visibility {
    return new Visibility(fields);
  }

  /** A write-only secret is absent from the type, not just from the value. */
  get input(): Fields {
    const result: Fields = {};
    for (const [name, field] of Object.entries(this.fields)) {
      if (!Role.of(field).primary && Boundary.of(field).in !== 'closed') result[name] = field;
    }

    return result;
  }

  get output(): Fields {
    const result: Fields = {};
    for (const [name, field] of Object.entries(this.fields)) {
      if (Boundary.of(field).out === 'closed') continue;
      result[name] = field;
    }

    return result;
  }

  /** What another process sent, a value that does not decode left as it is. */
  decode(record: Record<string, unknown>): Record<string, unknown> {
    const row: Record<string, unknown> = { ...record };
    for (const [key, field] of Object.entries(this.fields)) {
      if (record[key] === null || record[key] === undefined) continue;
      const verdict = Boundary.of(field).decode(record[key]);
      if ('value' in verdict) row[key] = verdict.value;
    }

    return row;
  }

  encode(record: Record<string, unknown>): Record<string, unknown> {
    return new RowBoundary(this.fields).encode(record);
  }
}
