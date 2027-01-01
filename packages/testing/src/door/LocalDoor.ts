import { createLocalRunner, Invocation, type InvocationContext } from '@fougere/core';
import type { EntityAddress } from './EntityAddress.js';
import type { CallDoor } from './CallDoor.js';
import type { DoorInput } from './DoorInput.js';

/** The facade itself, in this process. */
export class LocalDoor implements CallDoor {
  readonly name: string = 'local';

  constructor(protected readonly address: EntityAddress) {}

  async call(op: string, sent?: DoorInput): Promise<unknown> {
    const { app, name, surface } = this.address;

    return createLocalRunner(app, surface)(
      { address: name, op },
      this.invocation(op, sent),
    );
  }

  protected invocation(op: string, { id, input }: DoorInput = {}): InvocationContext {
    return {
      ...Invocation.empty,
      ...(id === undefined ? {} : { params: { [this.address.rowParameter(op)]: id } }),
      ...(input === undefined ? {} : { input }),
    };
  }
}
