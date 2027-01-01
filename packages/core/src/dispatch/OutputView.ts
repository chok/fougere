import { isObject, Visibility, type Fields, type SchemaView } from '@fougere/schema';
import { ResultRows } from './ResultRows.js';
import { AnswerSchema } from '../wire/AnswerSchema.js';
import type { Cardinality } from '../wire/Cardinality.js';
import type { OperationContract } from '../wire/OperationContract.js';

/** What one operation result may show. One of the two exits a validator watches. */
export class OutputView {
  constructor(
    readonly fields: Fields,
    readonly closed = false,
  ) {}

  static forSchema(schema: SchemaView): OutputView {
    return new OutputView(schema.getFields(), new AnswerSchema(schema).isClosed());
  }

  /**
   * What a caller receives, read back into the types its schema promises.
   * Ex: a `date-time` string becomes a `Date`.
   *
   * Documented: [the gradient](https://fougere.dev/docs/concepts/configuration).
   */
  static decode({ output, cardinality }: Pick<OperationContract, 'output' | 'cardinality'> = {}, answer: unknown): unknown {
    if (!output || answer === null || answer === undefined) return answer;
    const fields = output.getFields();
    const visibility = new Visibility(fields);
    const rows = ResultRows.fromAnswer(answer, fields, cardinality);

    return rows.with(rows.rows.map((row) => (isObject(row) ? visibility.decode(row) : row)));
  }

  encode(result: unknown, cardinality?: Cardinality): unknown {
    if (result === null || result === undefined) return result;

    const rows = ResultRows.fromAnswer(result, this.fields, cardinality);
    if (!rows.isAlone) return rows.with(rows.rows.map((row) => this.encode(row)));

    if (typeof result !== 'object') return result;

    const record = result as Record<string, unknown>;
    const scoped = this.closed
      ? Object.fromEntries(
          Object.keys(this.fields)
            .filter((key) => key in record)
            .map((key) => [key, record[key]]),
        )
      : record;

    return new Visibility(this.fields).encode(scoped);
  }
}
