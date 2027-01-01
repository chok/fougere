import type { App, OperationContext, OperationContract } from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import { AnswerFields } from './AnswerFields.js';

/** Refuses an answer whose values its operation's output forbids, in the process that answers it. */
export class OutputJudge {
  private readonly fields = new WeakMap<SchemaView, AnswerFields>();

  private constructor(private readonly app: App) {}

  /** Judges every operation this app answers from now on. */
  static watch(app: App): void {
    const judge = new OutputJudge(app);
    app.use(async (context, next) => {
      const answer = await next();
      if (!context.toAnotherProcess) judge.judge(context, answer);

      return answer;
    });
  }

  private judge(context: OperationContext, answer: unknown): void {
    const { output, cardinality } = this.contractOf(context) ?? {};
    if (!output) return;

    const refusals = new Set(this.fieldsOf(output).refusalsOf(answer, cardinality));
    if (refusals.size === 0) return;

    throw new Error(
      `[output] '${context.address}.${context.operation}' answers what ${output.name ?? 'its output'} forbids: ${[...refusals].join(', ')}`,
    );
  }

  private contractOf({
    address,
    operation,
    frond,
    handler,
  }: OperationContext): OperationContract | undefined {
    const surfaces = this.app.fronds
      .filter(({ name }) => name === frond)
      .flatMap(({ handlers }) =>
        handlers
          .filter((entry) => entry.address === address)
          .map(({ surface }) => surface),
      );

    return surfaces
      .map((surface) => this.app.operationsFor(address, surface)?.get(operation))
      .find((contract) => contract?.implementation.className === handler);
  }

  private fieldsOf(output: SchemaView): AnswerFields {
    const known = this.fields.get(output) ?? new AnswerFields(output);
    this.fields.set(output, known);

    return known;
  }
}
