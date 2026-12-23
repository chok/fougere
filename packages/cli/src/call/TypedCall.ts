import type { App, FrondCall, InvocationContext, Binding } from '@fougere/core';
import { lowerFirst } from '@fougere/core/contract';
import type { OperationContract } from '@fougere/core/descriptor';
import { Shapes } from '@fougere/schema';
import { kebabOf } from '../commands.js';
import type { TypedFlags } from './TypedFlags.js';

/**
 * An operation as a command line names it, and what its flags give each parameter.
 * Ex: `post.create --title Hi --views 3`.
 */
export class TypedCall {
  readonly address: FrondCall;

  private readonly contract: OperationContract | undefined;

  private readonly sources: readonly Binding['source'][];

  constructor(app: App, private readonly target: string) {
    const [, address = '', op = ''] = /^(.+)\.([^.]+)$/.exec(target) ?? [];
    this.address = { address: lowerFirst(address), op };
    this.contract = app.fronds.flatMap((frond) => frond.handlers)
      .find((handler) => handler.address === this.address.address)?.operations.get(op);
    this.sources = (this.contract?.binding ?? []).map(({ source }) => source);
  }

  invocation(flags: TypedFlags): InvocationContext {
    const fields = this.contract?.input?.getFields() ?? {};
    const parameters = new Set(this.sources.flatMap((source) => (source.kind === 'param' ? [source.name] : [])));
    const typed = flags.entries([...parameters, ...Object.keys(fields)]);
    const given = Object.fromEntries(typed.filter(([name]) => parameters.has(name)));
    const others = typed.filter(([name]) => !parameters.has(name));

    if (this.takesOptions()) return { params: {}, query: { ...given, ...Object.fromEntries(others) }, input: undefined, state: {} };
    if (others.length > 0) this.refuseUnknown(others[0]![0], [...parameters]);
    const input = Object.fromEntries(others.map(([name, value]) => [name, Shapes.fromQuery(fields[name]?.shape, value)]));

    return { params: {}, query: given, input, state: {} };
  }

  private takesOptions(): boolean {
    return this.sources.some(({ kind }) => kind === 'query');
  }

  /** An operation with a body judges its own fields; one without would leave the flag out in silence. */
  private refuseUnknown(name: string, parameters: readonly string[]): void {
    if (!this.contract || this.sources.some(({ kind }) => kind === 'input' || kind === 'fact')) return;

    const accepted = parameters.map((parameter) => `--${kebabOf(parameter)}`).join(', ') || 'none';
    throw new Error(`${this.target} has no --${name}. Its flags: ${accepted}.`);
  }
}
