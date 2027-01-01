import {
  CallFields,
  kebabOf,
  type App,
  type FrondCall,
  type InvocationContext,
} from '@fougere/core';
import type { OperationContract } from '@fougere/core/descriptor';
import { Shapes, type Shape } from '@fougere/schema';
import { FlagTable, type Flag } from './FlagTable.js';
import { ServedNames } from './ServedNames.js';
import type { TypedFlags } from './TypedFlags.js';

/**
 * An operation as a command line names it, and what its flags give each parameter.
 * Ex: `post.create --title Hi --views 3`.
 */
export class TypedCall {
  readonly address: FrondCall;

  private readonly contract: OperationContract | undefined;

  private readonly fields: CallFields;

  constructor(
    private readonly app: App,
    private readonly target: string,
  ) {
    this.address = new ServedNames(app).callOf(target);
    const { address, op } = this.address;
    this.contract = app.fronds
      .flatMap((frond) => frond.handlers)
      .find((handler) => handler.address === address && handler.operations.has(op))
      ?.operations.get(op);
    this.fields = new CallFields(this.contract ?? {});
  }

  /** Whether it may write, and in this process. */
  writesHere(): boolean {
    const { address, op } = this.address;
    const operation = this.app.operationsFor(address)?.get(op);

    return operation?.kind === 'command' && operation.placement !== 'remote';
  }

  invocation(flags: TypedFlags): InvocationContext {
    const names = this.fields.all.map(({ name }) => name);
    const typed = flags
      .entries(names)
      .filter(([name]) => name !== 'json' || names.includes(name));
    const unknown = typed.find(([name]) => !names.includes(name));
    if (unknown) this.refuseUnknown(unknown[0]);

    return this.fields.invocation(Object.fromEntries(typed));
  }

  /** An operation with a body or a list judges its own names; another would leave the flag out in silence. */
  private refuseUnknown(name: string): void {
    if (!this.contract || this.fields.takesBody || this.fields.takesList) return;

    throw new Error(`${this.target} has no --${name}.\n${this.usage()}`);
  }

  /** Ex: `Usage: fougere call post.create --title … [--view-count …]`. */
  usage(): string {
    const flags = this.flags().map(({ name, isRequired }) =>
      isRequired ? `--${name} …` : `[--${name} …]`,
    );

    return ['Usage: fougere call', this.target, ...flags].join(' ');
  }

  /** What the operation does, then its flags, one a line. */
  help(): string {
    if (!this.contract)
      throw new Error(
        `The code of ${this.target} is in another project, so its flags are not known here.`,
      );

    const lines = new FlagTable(
      this.flags().map((flag) => ({ ...flag, name: `--${flag.name}` })),
    ).lines();

    return [
      ...(this.contract.description ? [this.contract.description, ''] : []),
      this.usage(),
      ...(lines.length > 0 ? ['', ...lines] : []),
    ].join('\n');
  }

  /** The word for what a flag holds, a list being the flag given several times. */
  private typeOf(shape: Shape | undefined): string {
    const type = Shapes.typeOf(shape) ?? 'text';
    if (type === 'choice')
      return Shapes.withoutNull(shape)!
        .enum!.filter((value) => value !== null)
        .join('|');

    return type === 'array' ? 'list' : type;
  }

  private flags(): Flag[] {
    return this.fields.all
      .map(({ name, shape, isRequired, description }) => ({
        name: kebabOf(name),
        type: this.typeOf(shape),
        isRequired,
        description,
      }))
      .sort((one, other) => Number(other.isRequired) - Number(one.isRequired));
  }
}
