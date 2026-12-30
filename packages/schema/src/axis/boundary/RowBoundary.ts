import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import type { Verdict } from '../../lib/Verdict.js';
import { Boundary } from './Boundary.js';

type Row = Record<string, unknown>;

/** The boundary of a whole row: each field crosses by its own. */
export class RowBoundary {
  constructor(private readonly fields: Fields) {}

  /** A list is a row whose fields are its places. */
  static ofList(item: Field, { length }: readonly unknown[]): RowBoundary {
    return new RowBoundary(Object.fromEntries(Array.from({ length }, (_, index) => [index, item])));
  }

  decode(row: Row): Verdict {
    const decoded: Row = { ...row };
    for (const [key, field] of Object.entries(this.fields)) {
      if (row[key] === null || row[key] === undefined) continue;
      const verdict = Boundary.of(field).decode(row[key]);
      if ('message' in verdict) return { ...verdict, path: [key, ...(verdict.path ?? [])] };
      decoded[key] = verdict.value;
    }

    return { value: decoded };
  }

  /** Without the fields closed on the way out, nor a key it does not name when it is closed. */
  encode(row: Row, isClosed = false): Row {
    const encoded: Row = isClosed ? Object.fromEntries(Object.entries(row).filter(([key]) => Object.hasOwn(this.fields, key))) : { ...row };
    for (const [key, field] of Object.entries(this.fields)) {
      if (!Object.hasOwn(row, key)) continue;
      const boundary = Boundary.of(field);
      if (boundary.out === 'closed') delete encoded[key];
      else if (row[key] !== null && row[key] !== undefined) encoded[key] = boundary.encode(row[key]);
    }

    return encoded;
  }
}
