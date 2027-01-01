import { BootError } from '../BootError.js';
import type { SchemaView } from '@fougere/schema';
import type { BindingPlan } from '../wire/binding.js';
import type { OperationContract } from '../wire/OperationContract.js';
import type { DeclaredOperation } from './DeclaredOperation.js';
import { WrittenOutput } from './WrittenOutput.js';
import { WrittenParam } from './WrittenParam.js';
import type { Collected } from './WrittenType.js';

/** An operation written by hand, read into the contract the boot binds from. */
export class WrittenOperation {
  private readonly params: readonly WrittenParam[];

  private readonly output: WrittenOutput | undefined;

  constructor(
    private readonly name: string,
    private readonly operation: DeclaredOperation,
    /** The types a collector of its frond fills. */
    private readonly collected: Collected = new Set<string>(),
  ) {
    this.params = Object.entries(operation.params).map(
      ([param, declared]) => new WrittenParam(param, declared),
    );
    this.output =
      operation.output === undefined ? undefined : new WrittenOutput(operation.output);
  }

  contract(): OperationContract {
    const { errors, description } = this.operation;
    const input = this.input();
    const answer = this.output?.answer() ?? { cardinality: 'none' as const };
    const notData = this.output?.notData;

    return {
      signature: {
        name: this.name,
        params: this.params.map((param) => param.signed()),
        ...(this.output ? { returnType: this.output.returnType() } : {}),
        ...(notData ? { notData } : {}),
        ...(description ? { description } : {}),
      },
      binding: this.binding(),
      ...(input ? { input } : {}),
      ...answer,
      ...(errors ? { errors } : {}),
      ...(description ? { description } : {}),
    };
  }

  /** Where each parameter gets its value, in the order the method takes them. */
  binding(): BindingPlan {
    return this.params.map((param) => param.binding(this.collected));
  }

  /** The parameters that could each be its body, by name: one is, several are for the author to settle. */
  bodies(): Map<string, SchemaView> {
    return new Map(
      this.params
        .map((param) => [param.name, param.body(this.collected)] as const)
        .filter(
          (entry): entry is readonly [string, SchemaView] => entry[1] !== undefined,
        ),
    );
  }

  private input(): SchemaView | undefined {
    if (this.operation.input) return this.operation.input;

    const [body, ...others] = this.bodies().values();
    if (others.length > 0) {
      throw new BootError({
        code: 'operation-bodies-several',
        subject: this.name,
        message: `${this.name} takes ${others.length + 1} request bodies, and a request has one.`,
      });
    }

    return body;
  }
}
