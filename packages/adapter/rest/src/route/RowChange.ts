import type { BindingPlan } from '@fougere/core/descriptor';
import { Card } from '@fougere/schema';
import type { OperationMeta } from './OperationMeta.js';

const SENT = new Set(['param', 'input', 'query']);

/** What an operation changes of the one row it designates: the whole of it, or a part. */
export class RowChange {
  private constructor(
    readonly isWhole: boolean,
    /** The fields taken as parameters, which travel in the body. Ex: `title` in `retitle(id, title: Post['title'])`. */
    readonly fields: readonly string[] = [],
  ) {}

  /** Nothing when the operation designates no row, or takes anything else than that row. */
  static in({ binding = [], input }: OperationMeta): RowChange | undefined {
    const entities = new Set(
      binding.flatMap(({ source }) =>
        source.kind === 'param' && source.identifies ? [source.identifies] : [],
      ),
    );
    if (entities.size !== 1) return undefined;

    const [entity] = entities;
    const sent = binding.filter(
      ({ source }) =>
        SENT.has(source.kind) && !(source.kind === 'param' && source.identifies),
    );

    return sent.some(({ source }) => source.kind === 'input')
      ? RowChange.ofInput(input, entity!)
      : RowChange.ofParameters(sent, entity!);
  }

  private static ofInput(
    input: OperationMeta['input'],
    entity: string,
  ): RowChange | undefined {
    if (!input || Card.titleOf(input) !== entity) return undefined;
    if (input.getOpts().patch) return new RowChange(false);

    return input.derivation ? undefined : new RowChange(true);
  }

  private static ofParameters(sent: BindingPlan, entity: string): RowChange | undefined {
    const fields = sent.flatMap(({ source }) =>
      source.kind === 'param' && source.field?.entity === entity ? [source.name] : [],
    );

    return fields.length > 0 && fields.length === sent.length
      ? new RowChange(false, fields)
      : undefined;
  }
}
