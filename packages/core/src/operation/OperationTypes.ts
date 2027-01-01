import { ANONYMOUS_SCHEMA_NAME, type SchemaView } from '@fougere/schema';
import type { EffectiveOperation } from './EffectiveOperation.js';

/** What an operation takes and answers, by the names its author wrote. */
export class OperationTypes {
  constructor(private readonly operation: EffectiveOperation) {}

  input(): string | undefined {
    const body = this.operation.parameters.find(
      ({ binding }) => binding.source.kind === 'input',
    );

    return body?.type ?? this.nameOf(this.operation.input);
  }

  /** One answering no row has no schema to name: its type is the one written. */
  output(): string | undefined {
    const { output, cardinality, signature } = this.operation;
    const written = signature?.returnType?.raw?.replace(/^Promise<(.*)>$/s, '$1');

    return cardinality === 'none'
      ? (written ?? this.nameOf(output))
      : (this.nameOf(output) ?? written);
  }

  private nameOf(schema: SchemaView | undefined): string | undefined {
    if (schema?.name && schema.name !== ANONYMOUS_SCHEMA_NAME) return schema.name;

    return schema?.derivation?.sourceName;
  }
}
