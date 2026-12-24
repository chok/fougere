import { inferOperationKind, wordsOf } from '../wire/OperationContract.js';
import type { BindingSource } from '../wire/binding.js';
import { codeOf, refusalsOf, type Refusable } from '../wire/refusals.js';

/** The little of an operation its type is written from, of a scan as of a card. */
export interface TypedOperation extends Refusable {
  name: string;
  /** What each argument is filled from, in the order of the signature. */
  parameters: readonly { name: string; from: BindingSource['kind'] }[];
  /** Whether its body is an entity, or a view of one. */
  takesEntity?: boolean;
}

/**
 * One operation as the facade module types it: what it refuses, and which argument of its handler each part of a call is.
 * Ex: `{ errors: 'NOT_FOUND'; params: { id: 0 }; input: 1; writes: true }`.
 */
export class OperationType {
  private static readonly REMOVING = new Set(['delete', 'remove']);

  constructor(private readonly operation: TypedOperation) {}

  get name(): string {
    return this.operation.name;
  }

  get text(): string {
    const input = this.positionOf('input');
    const members = [
      `errors: ${this.errors}`,
      `params: ${this.params}`,
      ...(input === undefined ? [] : [`input: ${input}`]),
      ...(this.positionOf('query') === undefined ? [] : ['list: true']),
      ...(this.isWriting() ? ['writes: true'] : []),
    ];

    return `{ ${members.join('; ')} }`;
  }

  /** A string as the module writes it — a card names operations and codes this process did not choose. */
  static literal(text: string): string {
    return `'${JSON.stringify(text).slice(1, -1).replaceAll("'", "\\'")}'`;
  }

  private get kind(): Refusable['kind'] {
    return this.operation.kind ?? inferOperationKind(this.name);
  }

  private get errors(): string {
    return refusalsOf({ ...this.operation, kind: this.kind }).map((error) => OperationType.literal(codeOf(error))).join(' | ') || 'never';
  }

  private get params(): string {
    const positions = this.operation.parameters.flatMap(({ name, from }, position) => (from === 'param' ? [`${OperationType.literal(name)}: ${position}`] : []));

    return positions.length === 0 ? '{}' : `{ ${positions.join('; ')} }`;
  }

  private positionOf(from: BindingSource['kind']): number | undefined {
    const position = this.operation.parameters.findIndex((parameter) => parameter.from === from);

    return position === -1 ? undefined : position;
  }

  /** Known to change something: a command that removes, or that is handed a row. A command by its name alone may only read, `post.mine`. */
  private isWriting(): boolean {
    return this.kind === 'command' && (OperationType.REMOVING.has(wordsOf(this.name)[0]!) || this.operation.takesEntity === true);
  }
}
