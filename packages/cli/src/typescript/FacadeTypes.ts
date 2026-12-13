import type { CardOp, CardParam } from '@fougere/core';
import { objectTypeOf, typeOf } from './EntityTypes.js';
import { docCommentOf, propertyKey } from './syntax.js';

export type OpDescriptor = Pick<CardOp, 'name' | 'description' | 'input' | 'output' | 'cardinality' | 'params'>;

export interface FacadeTypesOptions {
  name?: string;
  exported?: boolean;
  /** The row class of each entity, by its name — what an op answering that entity returns. */
  rows?: Record<string, string>;
}

function returnTypeOf(op: OpDescriptor, rowType: string): string {
  switch (op.cardinality) {
    case 'many': return `${rowType}[]`;
    case 'page': return `${rowType}[] & { total?: number; endCursor?: string; hasMore?: boolean }`;
    case 'maybe': return `${rowType} | undefined`;
    case 'one': return rowType;
    case 'none': return 'unknown';
    default: return 'unknown';
  }
}

function typeOfParam({ from, schema }: CardParam, input: CardOp['input']): string {
  if (schema) return typeOf(schema);
  if (from === 'query') return 'ListOptions';

  return ['input', 'fact', 'pipe'].includes(from) && input ? objectTypeOf(input.properties, input.required ?? []) : 'unknown';
}

/** What the method takes, as its handler writes it. */
function parametersOf({ params, input }: OpDescriptor): string {
  return params.map((param, at) => {
    const name = /^[A-Za-z_$][\w$]*$/.test(param.name) ? param.name : `arg${at}`;
    const type = typeOfParam(param, input);
    if (params.slice(at).every((later) => later.optional)) return `${name}?: ${type}`;

    return `${name}: ${type}${param.optional ? ' | undefined' : ''}`;
  }).join(', ');
}

export class FacadeTypes {
  private constructor(private readonly operations: readonly OpDescriptor[]) {}

  static of(operations: readonly OpDescriptor[]): FacadeTypes {
    return new FacadeTypes(operations);
  }

  render(options: FacadeTypesOptions = {}): string {
    const name = options.name ?? 'Facade';
    const exported = options.exported === false ? '' : 'export ';
    const members = this.operations.map((operation) => {
      const doc = docCommentOf(operation.description, '  ');
      const rowType = options.rows?.[operation.output?.title ?? ''] ?? 'unknown';

      return `${doc}  ${propertyKey(operation.name)}(${parametersOf(operation)}): Promise<${returnTypeOf(operation, rowType)}>;`;
    });

    if (members.length === 0) return `${exported}interface ${name} {}`;

    return `${exported}interface ${name} {\n${members.join('\n')}\n}`;
  }
}
