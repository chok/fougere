import { CallFields, kebabOf, type CallField } from '@fougere/core';
import type { OperationContract } from '@fougere/core/descriptor';
import { Shapes } from '@fougere/schema';
import { Args, Flags } from '@oclif/core';
import type { ArgInput, FlagInput } from '@oclif/core/interfaces';

/**
 * What an operation takes, as oclif parses a command line: one word by position, the others by flag.
 * Ex: `product:update <id> --name Chair`.
 */
export class CommandShape {
  readonly args: ArgInput;

  readonly flags: FlagInput;

  private readonly fields: CallFields;

  constructor(
    contract: OperationContract,
    private readonly positional?: readonly string[],
  ) {
    this.fields = new CallFields(contract);
    const [byPosition, byFlag] = [
      this.byPosition,
      this.fields.all.filter((field) => !this.byPosition.includes(field)),
    ];
    this.args = Object.fromEntries(
      byPosition.map((field) => [field.name, CommandShape.argOf(field)]),
    );
    this.flags = Object.fromEntries(
      byFlag.map((field) => [kebabOf(field.name), CommandShape.flagOf(field)]),
    );
  }

  /** The call a parsed command line makes. */
  invocation(
    parsed: Readonly<Record<string, unknown>>,
  ): ReturnType<CallFields['invocation']> {
    const given = this.fields.all.map(({ name }) => [
      name,
      CommandShape.typed(parsed[name] ?? parsed[kebabOf(name)]),
    ]);

    return this.fields.invocation(
      Object.fromEntries(given.filter(([, value]) => value !== undefined)) as Record<
        string,
        unknown
      >,
    );
  }

  /** What `frond.config.ts` lists, else the first text the operation cannot do without. */
  private get byPosition(): readonly CallField[] {
    const { all } = this.fields;
    if (this.positional)
      return this.positional.flatMap(
        (name) => all.find((field) => field.name === name) ?? [],
      );

    return all
      .filter(
        ({ isRequired, shape }) =>
          isRequired && (Shapes.typeOf(shape) ?? 'text') === 'text',
      )
      .slice(0, 1);
  }

  private static argOf({ description, isRequired, shape }: CallField): ArgInput[string] {
    return Args.string({
      description,
      required: isRequired,
      options: CommandShape.wordsOf(shape),
    });
  }

  private static flagOf({
    description,
    isRequired,
    shape,
    default: value,
  }: CallField): FlagInput[string] {
    const type = Shapes.typeOf(shape);
    const common = { description, required: isRequired };
    if (type === 'boolean')
      return Flags.boolean({
        ...common,
        allowNo: true,
        default: value as boolean | undefined,
      });
    if (type === 'array')
      return Flags.string({
        ...common,
        helpValue: `<${CommandShape.itemOf(shape)}>`,
        multiple: true,
        multipleNonGreedy: true,
      });

    return Flags.string({
      ...common,
      helpValue: type === 'choice' ? undefined : `<${CommandShape.kindOf(type)}>`,
      options: CommandShape.wordsOf(shape),
      default: CommandShape.textOf(value),
    });
  }

  private static itemOf(shape: CallField['shape']): string {
    return CommandShape.kindOf(Shapes.typeOf(Shapes.withoutNull(shape)?.items));
  }

  /** What to type, a date being written whole. */
  private static kindOf(type: ReturnType<typeof Shapes.typeOf>): string {
    if (type === 'date') return new Date(0).toISOString().replace('1970', '2027');

    return type === 'object' ? 'json' : (type ?? 'text');
  }

  /** The values a closed set admits, as they are typed. */
  private static wordsOf(shape: CallField['shape']): string[] | undefined {
    const words = Shapes.withoutNull(shape)
      ?.enum?.filter((word) => word !== null)
      .map(String);

    return words?.length ? words : undefined;
  }

  private static textOf(value: unknown): string | undefined {
    if (value === undefined || value === null) return undefined;

    return typeof value === 'object' ? JSON.stringify(value) : String(value);
  }

  /** A flag given once may hold a whole list, written as JSON. */
  private static typed(value: unknown): unknown {
    return Array.isArray(value) && value.length === 1 ? value[0] : value;
  }
}
