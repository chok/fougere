import type { PresenterFieldMeta } from '../../descriptor/PresenterFieldMeta.js';
import type { ArgumentResolver } from '../../dispatch/ArgumentResolver.js';
import { WrittenOperation } from '../../frond/WrittenOperation.js';
import type { Collected } from '../../frond/WrittenType.js';
import type { BindingPlan } from '../../wire/binding.js';
import type { InvocationContext } from '../../wire/InvocationContext.js';

/** What the computed fields of a presenter take besides the rows, and where each value comes from. */
export class FieldArguments {
  private constructor(readonly plans: ReadonlyMap<string, BindingPlan>) {}

  static forFields(
    fields: readonly PresenterFieldMeta[],
    collected: Collected,
  ): FieldArguments {
    return new FieldArguments(
      new Map(
        fields
          .filter(({ params }) => params && Object.keys(params).length > 0)
          .map(
            ({ name, params }) =>
              [
                name,
                new WrittenOperation(name, { params: params! }, collected).binding(),
              ] as const,
          ),
      ),
    );
  }

  async resolve(
    invocation: InvocationContext,
    resolver: ArgumentResolver,
  ): Promise<Record<string, unknown[]>> {
    const args: Record<string, unknown[]> = {};
    for (const [field, plan] of this.plans)
      args[field] = await resolver.resolve(plan, invocation);

    return args;
  }
}
