import { Page } from '@fougere/core';
import { ShapeTypes } from '../type/ShapeTypes.js';
import type { ServedOperation } from './ServedOperation.js';

const SCALARS: Record<string, string> = {
  boolean: 'Boolean',
  number: 'Float',
  string: 'String',
};

/** What a root field answers: its GraphQL type, and the handler's answer as that type says it. */
export class OperationAnswer {
  private constructor(
    readonly type: any,
    readonly nullable: boolean,
    readonly read: (answer: unknown) => unknown = (answer) => answer,
  ) {}

  /** `pageOf` gives the page of a row type. */
  static fromOperation(
    operation: ServedOperation,
    pageOf: (rowType: any) => any,
  ): OperationAnswer {
    const {
      name,
      config,
      meta: {
        output,
        cardinality,
        signature: { returnType },
      },
    } = operation;
    const isAbsent =
      returnType?.nullable === true ||
      returnType?.undefined === true ||
      cardinality === 'maybe';
    const isList = returnType?.array === true || cardinality === 'many';
    const scalar = SCALARS[returnType?.name ?? ''];
    if (scalar)
      return new OperationAnswer(returnType?.array ? [scalar] : scalar, isAbsent);
    if (returnType?.name === 'void' || (!returnType && cardinality === 'none'))
      return new OperationAnswer('Boolean', true, () => null);

    const view = output && config.viewType?.(output, name);
    if (cardinality === 'page')
      return new OperationAnswer(pageOf(view ?? config.type), false, (answer) =>
        Page.from(answer as Page<unknown>),
      );

    const type = view ?? (returnType ? undefined : config.type);
    if (!type)
      return new OperationAnswer(
        isList ? ['String'] : 'String',
        isAbsent,
        OperationAnswer.textOf,
      );

    return isList
      ? new OperationAnswer([type], false)
      : new OperationAnswer(type, isAbsent);
  }

  private static textOf(answer: unknown): unknown {
    return Array.isArray(answer)
      ? answer.map(OperationAnswer.textOf)
      : (ShapeTypes.textOf(answer) ?? null);
  }
}
