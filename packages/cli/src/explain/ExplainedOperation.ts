import { relative } from 'node:path';
import type { EffectiveOperation } from '@fougere/core';
import { ANONYMOUS_SCHEMA_NAME, type SchemaView } from '@fougere/schema';
import type { ExplainResult } from './Explained.js';

/** One operation of the model, as `fougere explain` prints it: paths from the root, types by name. */
export class ExplainedOperation {
  constructor(private readonly operation: EffectiveOperation, private readonly root: string) {}

  result(): ExplainResult {
    const { operation, implementation, handler, kind, description, parameters, collectors, semantics, exposure, frond, placement, remote, reach } = this.operation;

    return {
      operation,
      handler: {
        class: implementation.className,
        address: handler.address,
        method: implementation.method,
        file: implementation.filePath ? relative(this.root, implementation.filePath) : null,
      },
      kind,
      description: description ?? null,
      input: this.input(),
      output: this.output(),
      parameters: parameters.map(({ name, type, optional, nullable, undefinable, binding }) =>
        ({ name, type, optional, nullable, undefinable, binding: { ...binding.source } })),
      collectors: collectors.map(({ typeName, className, filePath }) => ({ typeName, class: className, file: relative(this.root, filePath) })),
      semantics,
      exposure,
      frond,
      placement,
      remote: remote ?? null,
      reach,
    };
  }

  private input(): string | null {
    const body = this.operation.parameters.find(({ binding }) => binding.source.kind === 'input');

    return body?.type ?? this.nameOf(this.operation.input) ?? null;
  }

  private output(): ExplainResult['output'] {
    const written = this.operation.signature?.returnType?.raw;
    const type = this.nameOf(this.operation.output) ?? written?.replace(/^Promise<(.*)>$/s, '$1');

    return type ? { type, cardinality: this.operation.cardinality ?? null } : null;
  }

  private nameOf(schema: SchemaView | undefined): string | undefined {
    if (schema?.name && schema.name !== ANONYMOUS_SCHEMA_NAME) return schema.name;

    return schema?.derivation?.sourceName;
  }
}
