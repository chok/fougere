import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES, type App, type FrondCall, type InvocationContext, type Binding } from '@fougere/core';
import { lowerFirst } from '@fougere/core/contract';
import type { OperationContract } from '@fougere/core/descriptor';
import { Shapes, type Shape } from '@fougere/schema';
import type { ArgDef } from 'citty';
import pc from 'picocolors';
import { CommandArguments } from './CommandArguments.js';
import { kebabOf } from './kebabOf.js';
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
    const names = [...parameters, ...Object.keys(fields)];
    const typed = flags.entries(names).filter(([name]) => name !== 'json' || names.includes(name));
    const given = Object.fromEntries(typed.filter(([name]) => parameters.has(name)));
    const others = typed.filter(([name]) => !parameters.has(name));

    if (this.takesOptions()) return { params: {}, query: { ...given, ...Object.fromEntries(others) }, input: undefined, state: {} };
    if (others.length > 0) this.refuseUnknown(others[0]![0]);
    const input = Object.fromEntries(others.map(([name, value]) => [name, Shapes.fromQuery(fields[name]?.shape, value)]));

    return { params: {}, query: given, input, state: {} };
  }

  private takesOptions(): boolean {
    return this.sources.some(({ kind }) => kind === 'query');
  }

  /** An operation with a body judges its own fields; one without would leave the flag out in silence. */
  private refuseUnknown(name: string): void {
    if (!this.contract || this.sources.some(({ kind }) => kind === 'input' || kind === 'fact')) return;

    throw new Error(`${this.target} has no --${name}.\n${this.usage()}`);
  }

  /** Ex: `Usage: fougere call post.create --title … [--view-count …]`. */
  usage(): string {
    const flags = this.flags().map(({ name, isRequired }) => (isRequired ? `--${name} …` : `[--${name} …]`));

    return ['Usage: fougere call', this.target, ...flags].join(' ');
  }

  /** What the operation does, then its flags, one a line. */
  help(): string {
    if (!this.contract) throw new Error(`This project has no operation '${this.target}'. \`fougere explain\` lists them.`);

    const flags = this.flags();
    const width = Math.max(0, ...flags.map(({ name, type }) => name.length + type.length));

    return [
      ...(this.contract.description ? [this.contract.description, ''] : []),
      this.usage(),
      ...(flags.length > 0 ? [''] : []),
      ...flags.map(({ name, type, isRequired, description }) =>
        `  --${pc.cyan(name)} ${pc.dim(type)}${' '.repeat(width - name.length - type.length)}  ${[isRequired ? 'required' : '', description].filter(Boolean).join(' — ')}`.trimEnd()),
    ].join('\n');
  }

  /** The word for what a flag holds, a list being the flag given several times. */
  private typeOf(shape: Shape | undefined): string {
    const type = Shapes.typeOf(shape) ?? 'text';

    return type === 'array' ? 'list' : type;
  }

  private flags(): { name: string; type: string; isRequired: boolean; description?: string }[] {
    const fields = this.contract?.input?.getFields() ?? {};
    const inputs = Object.entries(new CommandArguments(fields, []).definitions as Record<string, ArgDef>).map(([name, { required, description }]) => {
      const field = Object.entries(fields).find(([one]) => kebabOf(one) === name)![1];

      return { name, type: this.typeOf(field.shape), isRequired: required === true, description };
    });
    const parameters = (this.contract?.binding ?? []).flatMap(({ source, optional }) =>
      (source.kind === 'param' ? [{ name: kebabOf(source.name), type: this.typeOf(source.shape), isRequired: !optional }] : []));
    const options = this.takesOptions()
      ? LIST_OPTION_KEYS.filter((key) => key !== 'where').map((key) => ({ name: kebabOf(key), type: this.typeOf(LIST_OPTION_SHAPES[key]), isRequired: false }))
      : [];

    return [...parameters, ...inputs, ...options].sort((one, other) => Number(other.isRequired) - Number(one.isRequired));
  }
}
