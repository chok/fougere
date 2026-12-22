import type { Container } from '@fougere/container';
import type { PresenterEntry } from '../../descriptor/PresenterEntry.js';
import type { ArgumentResolver } from '../../dispatch/ArgumentResolver.js';
import type { Presentation } from '../../dispatch/Presentation.js';
import { collectorKeyOf } from '../../prefab/collector.js';
import { presenterKeyOf } from '../../prefab/presenter.js';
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
    private readonly presenter: PresenterEntry,
    private readonly fields: readonly string[],
    private readonly scope: Container,
  ) {
    this.args = FieldArguments.of(presenter, { has: (type) => scope.has(collectorKeyOf(type)) });
  }

  async present(answer: unknown, invocation: InvocationContext, resolver: ArgumentResolver, contract: OperationContract): Promise<unknown> {
    const presenter = this.scope.resolve<Record<string, unknown>>(presenterKeyOf(this.presenter.entityName));
    const args = await this.args.resolve(invocation, resolver);

    return new PresenterExecutor(presenter, this.fields).present(answer, args, contract);
  }
}
