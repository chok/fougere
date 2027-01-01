import type { ArgDef } from 'citty';
import type { CliCommand } from './CliCommand.js';
import { FlagTable, type Flag } from './FlagTable.js';

/** What `fougere <command> --help` prints. */
export class CommandHelp {
  constructor(
    private readonly command: CliCommand,
    private readonly shown: { example?: string; hidden?: readonly string[] } = {},
  ) {}

  render(): string {
    const { name, description } = this.command;
    const flags = this.flags();
    const optional = flags.some(
      ({ name: flag, isRequired }) => flag.startsWith('--') && !isRequired,
    );
    const required = flags
      .filter(
        ({ isRequired, name: flag }) =>
          isRequired || flag.startsWith('<') || flag.startsWith('['),
      )
      .map(({ name: flag }) => (flag.startsWith('--') ? `${flag} …` : flag));

    return [
      description,
      '',
      ['Usage: fougere', name, ...required, ...(optional ? ['[flags]'] : [])].join(' '),
      ...(flags.length > 0 ? ['', ...new FlagTable(flags).lines()] : []),
      ...(this.shown.example ? ['', `Example: ${this.shown.example}`] : []),
    ].join('\n');
  }

  private flags(): Flag[] {
    const all = Object.entries(this.command.arguments.definitions)
      .filter(([name]) => !this.shown.hidden?.includes(name))
      .map(([name, definition]) => this.flagOf(name, definition));

    return [
      ...all.filter(({ name }) => !name.startsWith('--')),
      ...all.filter(({ name }) => name.startsWith('--')),
    ];
  }

  private flagOf(
    name: string,
    { type, required, description, valueHint, default: value, ...rest }: ArgDef,
  ): Flag {
    const options = (rest as { options?: readonly string[] }).options;
    const isPositional = type === 'positional';

    return {
      name: isPositional ? (required ? `<${name}>` : `[${name}]`) : `--${name}`,
      type: options?.join('|') ?? valueHint ?? (type === 'boolean' ? 'flag' : 'text'),
      isRequired: required === true && type !== 'boolean',
      description,
      ...(value === undefined || value === '' || value === false
        ? {}
        : { default: String(value) }),
    };
  }
}
