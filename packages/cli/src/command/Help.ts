import pc from 'picocolors';
import type { CliCommand } from './CliCommand.js';

/** What `fougere --help` prints: every command, by the moment one types it. */
export class Help {
  private static readonly MOMENTS: Record<string, readonly string[]> = {
    Start: ['new', 'add', 'dev', 'call'],
    Inspect: ['check', 'explain', 'graph', 'ports', 'logs'],
    Database: ['freeze', 'migrate'],
    Deploy: ['build', 'serve', 'keys', 'grant', 'load-test'],
    Share: ['sync', 'pack'],
    Shell: ['completion'],
  };

  constructor(private readonly commands: readonly CliCommand[]) {}

  render(): string {
    const width = Math.max(...this.commands.map(({ name }) => name.length));
    const listed = new Set(Object.values(Help.MOMENTS).flat());
    const moments = {
      ...Help.MOMENTS,
      Other: this.commands.map(({ name }) => name).filter((name) => !listed.has(name)),
    };
    const sections = Object.entries(moments).flatMap(([moment, names]) => {
      const commands = names.flatMap(
        (name) => this.commands.find((command) => command.name === name) ?? [],
      );
      if (commands.length === 0) return [];

      return [
        [
          '',
          pc.bold(moment),
          ...commands.map(
            ({ name, description }) => `  ${pc.cyan(name.padEnd(width))}  ${description}`,
          ),
        ].join('\n'),
      ];
    });

    return [
      'Usage: fougere <command>',
      ...sections,
      '',
      pc.dim('fougere <command> --help says what it takes.'),
    ].join('\n');
  }
}
