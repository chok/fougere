import type { OperationContract } from '@fougere/core/descriptor';
import type { DeclaredOperation, DeclaredOutput, DeclaredParam } from '@fougere/core/node';
import { isSchema } from '../type/isSchema.js';

/** A type as `fronds.ts` writes it, past the `optional` and `nullable` around it. */
export class Declared {
  private static readonly operations = new WeakMap<object, DeclaredOperation>();

  /** Keeps the operation a contract was read from. */
  static keep(contract: OperationContract, operation: DeclaredOperation): void {
    Declared.operations.set(contract, operation);
  }

  /** The operation a contract was read from, as `fronds.ts` writes it. */
  static operationOf(contract: OperationContract): DeclaredOperation | undefined {
    return Declared.operations.get(contract);
  }

  static typeOf(declared: DeclaredParam | undefined): unknown {
    return typeof declared === 'object' && 'type' in declared ? declared.type : declared;
  }

  /** The type of one of them, for a list. */
  static eachOf(declared: DeclaredParam | undefined): unknown {
    const type = Declared.typeOf(declared);

    return Array.isArray(type) ? type[0] : type;
  }

  /** Whether it is a schema, or a list of one, which says what of it goes out. */
  static schemasIn(output: DeclaredOutput): boolean {
    return isSchema(Declared.eachOf(output));
  }

  /** What the source wrote, where no value stands for the type. */
  static textOf(declared: unknown): string | undefined {
    return typeof declared === 'object' && declared !== null && 'raw' in declared ? (declared as { raw: string }).raw : undefined;
  }
}
