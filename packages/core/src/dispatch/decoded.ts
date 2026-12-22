import { Visibility, type SchemaView } from '@fougere/schema';
import { AnsweredRows } from './AnsweredRows.js';
import type { Cardinality } from '../wire/Cardinality.js';

/**
 * What a caller receives, read back into the types its schema promises.
 * Ex: a `date-time` string becomes a `Date`.
 *
 * Documented: [the gradient](https://fougere.dev/docs/concepts/configuration).
 */
export function decoded(schema: SchemaView | undefined, answer: unknown, cardinality?: Cardinality): unknown {
  if (!schema || answer === null || answer === undefined) return answer;

  const fields = schema.getFields();
  const visibility = Visibility.of(fields);
  const row = (one: unknown) => (one !== null && typeof one === 'object' && !Array.isArray(one)
    ? visibility.decode(one as Record<string, unknown>)
    : one);

  const answered = AnsweredRows.of(answer, fields, cardinality);

  return answered.with(answered.rows.map(row));
}
