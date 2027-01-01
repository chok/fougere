import { lowerFirst } from '@fougere/core/contract';
import type { App, FrondCall } from '@fougere/core';
import type { HandlerEntry } from '@fougere/core/descriptor';
import { ClosestName } from './ClosestName.js';

/** The operations of a project by the name one types, and what to say of a name it does not have. */
export class ServedNames {
  private readonly handlers: readonly HandlerEntry[];

  /** Whether some of its code is in another project, whose names are not known here. */
  private readonly isPartial: boolean;

  constructor(app: App) {
    this.handlers = app.fronds
      .filter((frond) => !frond.fromExtension)
      .flatMap((frond) => frond.handlers);
    this.isPartial = Object.keys(app.remotes).length > 0;
  }

  /** The address and the operation of `post.create`; refuses a name nothing here could serve. */
  callOf(name: string): FrondCall {
    const [, address, operation] = /^(.+)\.([^.]+)$/.exec(name) ?? [];
    if (address === undefined || operation === undefined)
      return this.refuseIncomplete(name);

    const call = { address: lowerFirst(address), op: operation };
    if (!this.operationsOf(call.address).includes(call.op))
      this.refuseUnknown(name, call);

    return call;
  }

  private operationsOf(address: string): string[] {
    return [
      ...new Set(
        this.handlers
          .filter((handler) => handler.address === address)
          .flatMap(({ operations }) => [...operations.keys()]),
      ),
    ];
  }

  private refuseIncomplete(name: string): never {
    const operations = this.operationsOf(lowerFirst(name));
    if (operations.length > 0)
      throw new Error(`Which operation of ${name}? It serves ${operations.join(', ')}.`);

    throw new Error(
      `'${name}' names no operation.${new ClosestName(this.addresses()).question(name) || ' Write post.list.'}`,
    );
  }

  private refuseUnknown(name: string, { address, op }: FrondCall): void {
    const operations = this.operationsOf(address);
    if (operations.length > 0) {
      throw new Error(
        `${address} has no ${op}.${new ClosestName(this.namesAt(address)).question(name) || ` It serves ${operations.join(', ')}.`}`,
      );
    }
    if (this.isPartial) return;

    throw new Error(
      `Nothing serves ${name}.${new ClosestName(this.addresses().flatMap((one) => this.namesAt(one))).question(name) || ' `fougere explain` lists what does.'}`,
    );
  }

  private addresses(): string[] {
    return [...new Set(this.handlers.map(({ address }) => address))];
  }

  private namesAt(address: string): string[] {
    return this.operationsOf(address).map((operation) => `${address}.${operation}`);
  }
}
