import { Visibility, type Fields } from '@fougere/schema';
import { AnsweredRows } from './AnsweredRows.js';
import type { Cardinality } from '../wire/Cardinality.js';

/** What one operation result may show. One of the two exits a validator watches. */
export class OutputView {
  constructor(
    readonly fields: Fields,
    readonly closed = false,
  ) {}

  encode(result: unknown, cardinality?: Cardinality): unknown {
    if (result === null || result === undefined) return result;

    const answered = AnsweredRows.of(result, this.fields, cardinality);
    if (!answered.isAlone) return answered.with(answered.rows.map((row) => this.encode(row)));

    if (typeof result !== 'object') return result;

    const record = result as Record<string, unknown>;
    const scoped = this.closed
      ? Object.fromEntries(
          Object.keys(this.fields)
            .filter((key) => key in record)
            .map((key) => [key, record[key]]),
        )
      : record;

    return Visibility.of(this.fields).encode(scoped);
  }
}
