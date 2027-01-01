import type { OperationContract } from '@fougere/core/descriptor';
import type {
  DeclaredOperation,
  DeclaredOutput,
  DeclaredParam,
} from '@fougere/core/node';
import { isSchema } from '../type/isSchema.js';

/** A type as `fronds.ts` writes it, past the `optional` and `nullable` around it. */
export class OperationSource {
  private static readonly operations = new WeakMap<object, DeclaredOperation>();

  /** Keeps the operation a contract was read from. */
  static record(contract: OperationContract, operation: DeclaredOperation): void {
    OperationSource.operations.set(contract, operation);
  }

  /** The operation a contract was read from, as `fronds.ts` writes it. */
  static operationOf(contract: OperationContract): DeclaredOperation | undefined {
    return OperationSource.operations.get(contract);
  }

  static typeOf(param: DeclaredParam | undefined): unknown {
    return typeof param === 'object' && 'type' in param ? param.type : param;
  }

  /** The type of one of them, for a list. */
  static itemTypeOf(param: DeclaredParam | undefined): unknown {
    const type = OperationSource.typeOf(param);

    return Array.isArray(type) ? type[0] : type;
  }

  /** Whether it is a schema, or a list of one, which says what of it goes out. */
  static hasSchema(output: DeclaredOutput): boolean {
    return isSchema(OperationSource.itemTypeOf(output));
  }

  /** What the source wrote, where no value stands for the type. */
  static rawText(param: unknown): string | undefined {
    return typeof param === 'object' && param !== null && 'raw' in param
      ? (param as { raw: string }).raw
      : undefined;
  }
}
