import { Lifecycle, Role, Shapes, Visibility, type Field, type Fields, type ShapeType } from '@fougere/schema';
import type { ArgDef, ArgsDef } from 'citty';
import { kebabOf } from '@fougere/core/contract';

/** The fields of an entity as a command line gives them: one word by position, the others by flag. */
export class CommandArguments {
  /** What a flag cannot be given a default for. */
  private static readonly WITHOUT_DEFAULT: ReadonlySet<ShapeType | undefined> = new Set<ShapeType | undefined>(['boolean', 'object', 'array', undefined]);

  readonly definitions: ArgsDef;

  /** The name of the field each flag stands for. */
  private readonly fieldOf: ReadonlyMap<string, string>;

  constructor(private readonly fields: Fields, positional?: readonly string[]) {
    const written = Object.entries(this.written()).filter(([, field]) => Role.of(field).relation?.kind !== 'many');
    const byPosition = positional ?? written.filter(([name, field]) => this.canBePositional(name, field)).slice(0, 1).map(([name]) => name);

    this.fieldOf = new Map(Object.keys(fields).map((name) => [kebabOf(name), name]));
    this.definitions = Object.fromEntries(written.map(([name, field]) => [kebabOf(name), this.define(field, byPosition.includes(name))]));
  }

  /** How the command is written, less what may be left out. */
  usage(command: string): string {
    const required = Object.entries(this.definitions as Record<string, ArgDef>).filter(([, { required: isRequired }]) => isRequired);

    return ['Usage: fougere', command, ...required.map(([name, { type }]) => (type === 'positional' ? `<${name}>` : `--${name} …`))].join(' ');
  }

  isMissing(typed: Record<string, unknown>): boolean {
    return Object.entries(this.definitions as Record<string, ArgDef>).some(([name, { required: isRequired }]) => isRequired && (typed[name] ?? '') === '');
  }

  /** The definitions with nothing required, for a parser whose refusal names no usage. */
  lenient(): ArgsDef {
    return Object.fromEntries(Object.entries(this.definitions).map(([name, definition]) => [name, { ...definition, required: false }])) as ArgsDef;
  }

  positionals(): string[] {
    return this.namesOf((type) => type === 'positional');
  }

  flags(): string[] {
    return this.namesOf((type) => type !== 'positional');
  }

  /** What was typed, each text read as its field says. */
  read(typed: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(Object.entries(typed)
      .filter(([flag]) => flag !== '_' && flag !== '--')
      .map(([flag, value]) => {
        const name = this.fieldOf.get(flag) ?? flag;

        return [name, Shapes.fromText(this.fields[name]?.shape, value)];
      }));
  }

  private namesOf(isWanted: (type: ArgDef['type']) => boolean): string[] {
    return Object.entries(this.definitions as Record<string, ArgDef>).filter(([, { type }]) => isWanted(type)).map(([name]) => name);
  }

  /** The fields a caller writes, or the primary alone when it writes none: naming a row is then the whole request. */
  private written(): Fields {
    const { input } = Visibility.of(this.fields);
    if (Object.keys(input).length > 0) return input;

    return Object.fromEntries(Object.entries(this.fields).filter(([, field]) => Role.of(field).primary));
  }

  private isRequired(field: Field): boolean {
    return Role.of(field).primary || (!Shapes.of(field.shape).nullable && Lifecycle.of(field).create === undefined);
  }

  private canBePositional(name: string, field: Field): boolean {
    const type = Shapes.typeOf(field.shape);

    return name !== 'force' && this.isRequired(field) && !this.optionsOf(field) && type !== 'boolean' && type !== 'date';
  }

  private optionsOf(field: Field): string[] | undefined {
    const values = Shapes.of(field.shape).base?.enum?.filter((value) => value !== null).map(String);

    return values?.length ? values : undefined;
  }

  private define(field: Field, isPositional: boolean): ArgDef {
    const type = Shapes.typeOf(field.shape);
    const value = Lifecycle.of(field).create?.value;
    const common = { description: field.shape?.description, required: this.isRequired(field) };
    if (type === 'boolean') return { ...common, type, ...(value === undefined ? {} : { default: value as boolean }) };

    const withDefault = { ...common, ...(value === undefined || CommandArguments.WITHOUT_DEFAULT.has(type) ? {} : { default: String(value) }) };
    const options = this.optionsOf(field);
    if (options) return isPositional ? { ...withDefault, type: 'positional', valueHint: options.join('|') } : { ...withDefault, type: 'enum', options };

    return { ...withDefault, type: isPositional ? 'positional' : 'string' };
  }
}
