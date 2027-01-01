import type { CardOp, CardParam } from '@fougere/core';
import { docCommentOf, isIdentifier, propertyKey } from './syntax.js';
import { ValueType } from './ValueType.js';

export type OpDescriptor = Pick<
  CardOp,
  'name' | 'description' | 'input' | 'output' | 'cardinality' | 'params'
>;

export interface FacadeTypesOptions {
  name?: string;
  exported?: boolean;
  /** The row class of each entity, by its name — what an op answering that entity returns. */
  rows?: Record<string, string>;
}

/** The operations of a handler as the interface a caller is typed by, from a card. */
export class FacadeTypes {
  constructor(private readonly operations: readonly OpDescriptor[]) {}

  render({
    name = 'Facade',
    exported = true,
    rows = {},
  }: FacadeTypesOptions = {}): string {
    const members = this.operations.map(
      (operation) =>
        `${docCommentOf(operation.description, '  ')}  ${propertyKey(operation.name)}(${this.parameters(operation)}): Promise<${this.answer(operation, rows)}>;`,
    );
    const body = members.length === 0 ? '{}' : `{\n${members.join('\n')}\n}`;

    return `${exported ? 'export ' : ''}interface ${name} ${body}`;
  }

  private answer(
    { cardinality, output }: OpDescriptor,
    rows: Record<string, string>,
  ): string {
    const row = rows[output?.title ?? ''] ?? 'unknown';
    switch (cardinality) {
      case 'many':
        return `${row}[]`;
      case 'page':
        return `${row}[] & { total?: number; endCursor?: string; hasMore?: boolean }`;
      case 'maybe':
        return `${row} | undefined`;
      case 'one':
        return row;
      default:
        return 'unknown';
    }
  }

  /** What the method takes, as its handler writes it. */
  private parameters({ params, input }: OpDescriptor): string {
    return params
      .map((param, index) => {
        const name = isIdentifier(param.name) ? param.name : `arg${index}`;
        const type = this.parameter(param, input);
        if (params.slice(index).every((later) => later.optional))
          return `${name}?: ${type}`;

        return `${name}: ${type}${param.optional ? ' | undefined' : ''}`;
      })
      .join(', ');
  }

  private parameter({ from, schema }: CardParam, input: CardOp['input']): string {
    if (schema) return new ValueType(schema).text();
    if (from === 'query') return 'ListOptions';

    return ['input', 'event'].includes(from) && input
      ? ValueType.object(input.properties, input.required)
      : 'unknown';
  }
}
