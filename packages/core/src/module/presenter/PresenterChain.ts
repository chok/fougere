import { Key } from '../../wire/Key.js';
import type { Container } from '@fougere/container';
import type { PresenterFieldMeta } from '../../descriptor/PresenterFieldMeta.js';
import type { ArgumentResolver } from '../../dispatch/ArgumentResolver.js';
import { OutputView } from '../../dispatch/OutputView.js';
import type { Presentation } from '../../dispatch/Presentation.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';
import { WrittenOperation } from '../../frond/WrittenOperation.js';
import { AnswerSchema } from '../../wire/AnswerSchema.js';
import type { OperationContract } from '../../wire/OperationContract.js';
import { FieldArguments } from './FieldArguments.js';
import { PresenterExecutor } from './PresenterExecutor.js';

/**
 * The computed fields a `Present<Post>` chain adds to an answer.
 *
 * Documented: [presenters](https://fougere.dev/docs/data/computed-field).
 */
export class PresenterChain implements Presentation {
  private readonly args: FieldArguments;

  private readonly outputs: ReadonlyMap<string, OutputView>;

  constructor(
    private readonly entity: string,
    fields: readonly PresenterFieldMeta[],
    private readonly scope: Container,
    /** An entity of this app that keeps a field from its callers. */
    private readonly hiding: string | undefined,
  ) {
    this.args = FieldArguments.forFields(fields, {
      has: (type) => scope.has(Key.collect(type)),
    });
    this.outputs = new Map(
      fields.map((field) => [field.name, this.outputOf(field)] as const),
    );
  }

  async present(
    answer: unknown,
    invocation: InvocationContext,
    resolver: ArgumentResolver,
    contract: OperationContract,
  ): Promise<unknown> {
    const presenter = this.scope.resolve<Record<string, unknown>>(
      Key.present(this.entity),
    );
    const args = await this.args.resolve(invocation, resolver);

    return new PresenterExecutor(presenter, this.outputs).present(answer, args, contract);
  }

  /** What may leave of a computed field, by the rule an operation's answer leaves by. */
  private outputOf({ name, output }: PresenterFieldMeta): OutputView {
    const contract = new WrittenOperation(name, { params: {}, output }).contract();
    const outputClosed =
      contract.output !== undefined && new AnswerSchema(contract.output).isClosed();

    return OutputView.forContract(
      `${Key.present(this.entity)}.${name}`,
      { ...contract, outputClosed },
      this.hiding,
    );
  }
}
