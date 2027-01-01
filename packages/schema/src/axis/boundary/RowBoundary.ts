import type { Field } from '../../field/Field.js';
import type { Fields } from '../../field/Fields.js';
import type { Verdict } from '../../lib/Verdict.js';
import { Boundary } from './Boundary.js';

type Row = Record<string, unknown>;

export class RowBoundary {
  constructor(private readonly fields: Fields) {}

  decode(
    row: Row,
    read = (field: Field, value: unknown) => new Boundary(field).decode(value),
  ): Verdict {
    const decoded: Row = { ...row };
    for (const [key, field] of Object.entries(this.fields)) {
      if (row[key] === null || row[key] === undefined) continue;
      const verdict = read(field, row[key]);
      if ('message' in verdict)
        return { ...verdict, path: [key, ...(verdict.path ?? [])] };
      decoded[key] = verdict.value;
    }

    return { value: decoded };
  }

  encode(row: Row, isClosed = false): Row {
    const encoded: Row = isClosed
      ? Object.fromEntries(
          Object.entries(row).filter(([key]) => Object.hasOwn(this.fields, key)),
        )
      : { ...row };
    for (const [key, field] of Object.entries(this.fields)) {
      if (!Object.hasOwn(row, key)) continue;
      const boundary = new Boundary(field);
      if (boundary.out === 'closed') delete encoded[key];
      else if (row[key] !== null && row[key] !== undefined)
        encoded[key] = boundary.encode(row[key]);
    }

    return encoded;
  }
}
