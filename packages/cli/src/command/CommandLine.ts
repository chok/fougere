import { readdir } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { App } from '@fougere/core';
import { Project } from '@fougere/core/node';
import { defineCommand, runCommand } from 'citty';
import { ProjectLoader } from '../ProjectLoader.js';
import { Ui } from '../terminal/Ui.js';
import { ClosestName } from './ClosestName.js';
import { CliCommand } from './CliCommand.js';
import type { Command, Typed } from './Command.js';
import { CommandHelp } from './CommandHelp.js';
import { Help } from './Help.js';
import { kebabOf } from '@fougere/core/contract';
import { TypedFlags } from './TypedFlags.js';

type CommandClass = (new (app: App, ui: Ui) => Command) &
  Pick<
    typeof Command,
    'runsBuild' | 'readsFlags' | 'readsProject' | 'example' | 'hidden'
  >;

const HELP: ReadonlySet<string | undefined> = new Set([
  'help',
  '--help',
  '-h',
  undefined,
]);

/** What was typed after `fougere`: one command of the app, and its words. */
export class CommandLine {
  private readonly ui = new Ui();

  private readonly commands: readonly CliCommand[];

  /** `root` is where `app/commands/` holds how each command prints. */
  constructor(
    private readonly app: App,
    private readonly root = new URL('../..', import.meta.url).pathname,
  ) {
    this.commands = CliCommand.in(app);
  }

  async run([name, ...words]: readonly string[] = process.argv.slice(2)): Promise<void> {
    try {
      if (HELP.has(name)) return this.ui.line(new Help(this.commands).render());

      const command = this.commands.find((one) => one.name === name);
      if (!command)
        throw new Error(
          `Unknown command '${name}'.${new ClosestName(this.commands.map((one) => one.name)).question(name!)}`,
        );

      await this.runCommand(command, words);
    } catch (refusal) {
      this.ui.error(refusal instanceof Error ? refusal.message : String(refusal));
      process.exit(1);
    }
  }

  private async runCommand(command: CliCommand, words: readonly string[]): Promise<void> {
    const CommandOf = await this.classOf(command);
    const printed = new CommandOf(this.app, this.ui);
    const meta = { name: `fougere ${command.name}`, description: command.description };
    const definition = defineCommand({
      meta,
      args: command.arguments.lenient(),
      run: ({ args }) => {
        if (command.arguments.isMissing(args))
          throw new Error(command.arguments.usage(command.name));
        if (!CommandOf.readsFlags) this.refuseUnknown(command, args);

        return printed.run(command.arguments.read(args));
      },
    });

    const isHelp = words.some((word) => word === '--help' || word === '-h');
    if (!isHelp && CommandOf.readsProject) this.refuseOutside(words);
    if (!CommandOf.runsBuild)
      await ProjectLoader.install(Project.around(process.cwd()).root);
    if (!isHelp) return void (await runCommand(definition, { rawArgs: [...words] }));

    const word = words.find((one) => !one.startsWith('-'));
    if (word === undefined || !(await printed.help(word)))
      this.ui.line(new CommandHelp(command, CommandOf).render());
  }

  /** An empty answer outside a project would read as an empty project. */
  private refuseOutside(words: readonly string[]): void {
    const typed = new TypedFlags(words)
      .entries(['root'])
      .find(([name]) => name === 'root')?.[1];
    if (typeof typed === 'string') {
      if (!new Project(resolve(typed)).exists())
        throw new Error(`No Fougere project in ${typed}.`);
    } else if (!Project.around(process.cwd()).exists()) {
      throw new Error(
        'No Fougere project here, nor above.\nGo into one, or create it: fougere new shop',
      );
    }
  }

  /** A flag or a word the command does not have would be left out in silence. */
  private refuseUnknown(
    { name, arguments: accepted }: CliCommand,
    { _: words, ...typed }: Typed & { _: string[] },
  ): void {
    const flag = Object.keys(typed)
      .map(kebabOf)
      .find((one) => !(one in accepted.definitions));
    if (flag !== undefined)
      throw new Error(
        `fougere ${name} has no --${flag}.${new ClosestName(accepted.flags().map((one) => `--${one}`)).question(`--${flag}`)}`,
      );

    const extra = words[accepted.positionals().length];
    if (extra === undefined) return;

    throw new Error(
      `fougere ${name} does not take '${extra}'.${'root' in accepted.definitions ? ` Use --root ${extra} for a project elsewhere.` : ''}`,
    );
  }

  private async classOf({ name }: CliCommand): Promise<CommandClass> {
    const directory = join(this.root, 'app', 'commands');
    const file = (await readdir(directory)).find(
      (one) =>
        /Command\.[jt]s$/.test(one) &&
        !one.endsWith('.d.ts') &&
        kebabOf(basename(one).replace(/Command\..*$/, '')) === name,
    );
    if (!file) throw new Error(`${directory} holds no command for '${name}'.`);

    return (
      (await import(pathToFileURL(join(directory, file)).href)) as {
        default: CommandClass;
      }
    ).default;
  }
}
