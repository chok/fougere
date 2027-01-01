import { lowerFirst, upperFirst } from '@fougere/schema';
import type { SchemaDraft } from '../draft/SchemaDraft.js';
import { OperationAnswer } from './OperationAnswer.js';
import { OperationArguments } from './OperationArguments.js';
import type { OperationsConfig } from './OperationsConfig.js';
import { ServedOperation } from './ServedOperation.js';

/** The operations of one handler, each a root field. */
export class HandlerOperations {
  constructor(
    private readonly draft: SchemaDraft,
    private readonly config: OperationsConfig,
  ) {}

  register(): void {
    for (const [name, meta] of this.config.operations) {
      if (typeof this.config.facade[name] !== 'function') {
        throw new Error(
          `GraphQL EffectiveOperation table exposes '${name}' but its facade does not.`,
        );
      }
      const { signature } = meta;
      if (signature)
        this.registerField(
          new ServedOperation(name, { ...meta, signature }, this.config),
        );
    }
  }

  private registerField(operation: ServedOperation): void {
    const {
      name,
      meta: { kind, description },
      rootField,
    } = operation;
    if (!kind) {
      throw new Error(
        `GraphQL cannot project '${name}' without its resolved operation kind. Pass the EffectiveOperation table produced by core.`,
      );
    }

    const fieldArguments = new OperationArguments(this.draft, operation);
    const answer = OperationAnswer.fromOperation(operation, (rowType) =>
      this.pageType(rowType, name),
    );
    const owner = {
      origin: `${this.config.origin ?? this.config.name}.${name}`,
      key: `${lowerFirst(this.config.name)}.${name}`,
    };

    this.draft.addRootField(kind, rootField, owner, (t) =>
      t.field({
        type: answer.type,
        nullable: answer.nullable,
        args: fieldArguments.define(t),
        ...(description && { description }),
        resolve: async (
          _parent: unknown,
          values: Record<string, unknown>,
          context: { state?: Record<string, unknown> } | undefined,
        ) =>
          answer.read(
            await this.config.facade[name]!(
              fieldArguments.invocation(values, context?.state ?? {}),
            ),
          ),
      }),
    );
  }

  /** The page of the handler's own rows is named after it, that of a view after the operation answering it. */
  private pageType(rowType: any, operationName: string): any {
    const owner = this.config.typeName ?? this.config.name;
    const name = `${owner}${rowType === this.config.type ? '' : upperFirst(operationName)}List`;

    return this.draft.shared(`page ${name}`, () =>
      this.draft.objectType(name, `the page ${name}`, (t) => ({
        items: t.field({
          type: [rowType],
          nullable: false,
          resolve: ({ items }: any) => items,
        }),
        total: t.exposeInt('total', { nullable: true }),
        endCursor: t.exposeString('endCursor', { nullable: true }),
        hasMore: t.exposeBoolean('hasMore', { nullable: true }),
      })),
    );
  }
}
