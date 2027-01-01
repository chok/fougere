import type { Signature } from '@fougere/core/descriptor';
import { pluralOf, upperFirst } from '@fougere/schema';
import type { OperationMeta } from './OperationMeta.js';
import type { OperationsConfig } from './OperationsConfig.js';

/** One operation of a handler, and the names GraphQL gives it. */
export class ServedOperation {
  constructor(
    readonly name: string,
    readonly meta: OperationMeta & { signature: Signature },
    readonly config: OperationsConfig,
  ) {}

  get rootField(): string {
    return ServedOperation.rootFieldOf(this.name, this.config.name, this.meta);
  }

  /** What its input and its own types are named after. Ex: `PublishBlogPost`. */
  get inputPrefix(): string {
    return `${upperFirst(this.name)}${this.owner}`;
  }

  get owner(): string {
    return this.config.typeName ?? this.config.name;
  }

  /** The root field an operation answers to — what the frond stated, else what its name derives. */
  static rootFieldOf(
    name: string,
    handler: string,
    meta: Pick<OperationMeta, 'protocols'>,
  ): string {
    return meta.protocols?.graphql ?? ServedOperation.derivedField(name, handler);
  }

  private static derivedField(name: string, handler: string): string {
    const row = handler.charAt(0).toLowerCase() + handler.slice(1);

    switch (name) {
      case 'list':
        return pluralOf(row);
      case 'findById':
        return row;
      case 'create':
      case 'update':
      case 'delete':
        return `${name}${handler}`;
      default:
        return name;
    }
  }
}
