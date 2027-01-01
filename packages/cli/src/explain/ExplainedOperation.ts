import { relative } from 'node:path';
import { OperationTypes, type EffectiveOperation } from '@fougere/core';
import type { ExplainResult } from './Explained.js';

/** One operation of the model, as `fougere explain` prints it: paths from the root, types by name. */
export class ExplainedOperation {
  constructor(
    private readonly operation: EffectiveOperation,
    private readonly root: string,
  ) {}

  result(): ExplainResult {
    const {
      operation,
      implementation,
      handler,
      kind,
      description,
      parameters,
      collectors,
      semantics,
      exposure,
      frond,
      placement,
      remote,
      reach,
    } = this.operation;

    return {
      operation,
      handler: {
        class: implementation.className,
        address: handler.address,
        method: implementation.method,
        file: implementation.filePath
          ? relative(this.root, implementation.filePath)
          : null,
      },
      kind,
      description: description ?? null,
      input: new OperationTypes(this.operation).input() ?? null,
      output: this.output(),
      parameters: parameters.map(
        ({ name, type, optional, nullable, undefinable, binding }) => ({
          name,
          type,
          optional,
          nullable,
          undefinable,
          binding: { ...binding.source },
        }),
      ),
      collectors: collectors.map(({ typeName, className, filePath }) => ({
        typeName,
        class: className,
        file: relative(this.root, filePath),
      })),
      semantics,
      exposure,
      frond,
      placement,
      remote: remote ?? null,
      reach,
    };
  }

  private output(): ExplainResult['output'] {
    const type = new OperationTypes(this.operation).output();
    const { cardinality } = this.operation;

    return type
      ? { type, cardinality: cardinality === 'none' ? null : (cardinality ?? null) }
      : null;
  }
}
