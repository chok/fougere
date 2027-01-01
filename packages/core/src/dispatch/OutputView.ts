import { isObject, Visibility, type Fields } from '@fougere/schema';
import { ResultRows } from './ResultRows.js';
import type { Cardinality } from '../wire/Cardinality.js';
import type { OperationContract } from '../wire/OperationContract.js';
import { UndeclaredAnswer } from './UndeclaredAnswer.js';

type Answering = Pick<OperationContract, 'output' | 'signature'> & {
  outputClosed: boolean;
};

/** What may leave of an answer, an operation's or a computed field's: what is stated is masked, what is not is refused. */
export class OutputView {
  constructor(
    readonly fields: Fields,
    readonly closed = false,
    private readonly undeclared?: UndeclaredAnswer,
  ) {}

  /** `subject` names who answers, and `hiding` an entity of the app that keeps a field from its callers, when one does. */
  static forContract(
    subject: string,
    { output, outputClosed, signature }: Answering,
    hiding: string | undefined,
  ): OutputView {
    const fields = output?.getFields?.() ?? {};
    const isUndeclared = signature !== undefined && signature.returnType === undefined;

    return new OutputView(
      fields,
      outputClosed,
      hiding && isUndeclared ? new UndeclaredAnswer(subject, fields, hiding) : undefined,
    );
  }

  /**
   * What a caller receives, read back into the types its schema promises.
   * Ex: a `date-time` string becomes a `Date`.
   *
   * Documented: [the gradient](https://fougere.dev/docs/concepts/configuration).
   */
  static decode(
    { output, cardinality }: Pick<OperationContract, 'output' | 'cardinality'> = {},
    answer: unknown,
  ): unknown {
    if (!output || answer === null || answer === undefined) return answer;
    const fields = output.getFields();
    const visibility = new Visibility(fields);
    const rows = ResultRows.fromAnswer(answer, fields, cardinality);

    return rows.with(
      rows.rows.map((row) => (isObject(row) ? visibility.decode(row) : row)),
    );
  }

  /** Refuses an answer nothing states, when it could hold a field no caller may see. */
  judge(answer: unknown): void {
    this.undeclared?.judge(answer);
  }

  encode(result: unknown, cardinality?: Cardinality): unknown {
    if (result === null || result === undefined) return result;

    const rows = ResultRows.fromAnswer(result, this.fields, cardinality);
    if (!rows.isAlone) return rows.with(rows.rows.map((row) => this.encode(row)));

    if (
      typeof result !== 'object' ||
      (!this.closed && Object.keys(this.fields).length === 0)
    )
      return result;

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
