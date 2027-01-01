import { Key } from '../../wire/Key.js';
import type { Container } from '@fougere/container';
import type { PresenterFieldMeta } from '../../descriptor/PresenterFieldMeta.js';
import type { ArgumentResolver } from '../../dispatch/ArgumentResolver.js';
import type { Presentation } from '../../dispatch/Presentation.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';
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

  constructor(
    private readonly entity: string,
    private readonly fields: readonly PresenterFieldMeta[],
    private readonly scope: Container,
  ) {
    this.args = FieldArguments.forFields(fields, { has: (type) => scope.has(Key.collect(type)) });
  }

  async present(answer: unknown, invocation: InvocationContext, resolver: ArgumentResolver, contract: OperationContract): Promise<unknown> {
    const presenter = this.scope.resolve<Record<string, unknown>>(Key.present(this.entity));
    const args = await this.args.resolve(invocation, resolver);

    return new PresenterExecutor(presenter, this.fields).present(answer, args, contract);
  }
}
