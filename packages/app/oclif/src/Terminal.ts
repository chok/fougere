import { realpathSync } from 'node:fs';
import { dirname } from 'node:path';
import { Config, handle, run } from '@oclif/core';
import type { App } from '@fougere/core';
import { OperationCommand } from './OperationCommand.js';

/** The operations of an app, as a program of oclif. */
export class Terminal {
  readonly commands: OperationCommand['entry'][];

  constructor(app: App) {
    this.commands = app.fronds.flatMap((frond) =>
      frond.handlers.flatMap((handler) =>
        [...handler.operations].map(
          ([operation, contract]) =>
            new OperationCommand(app, frond, handler, operation, contract).entry,
        ),
      ),
    );
  }

  async run(argv: string[]): Promise<void> {
    const config = await Config.load({ root: Terminal.directory });
    config.pjson.oclif.topicSeparator ??= ' ';
    (
      config as unknown as { insertLegacyPlugins(plugins: unknown[]): void }
    ).insertLegacyPlugins([this.plugin]);

    await run(argv, config).catch(handle);
  }

  /** Where the program is, wherever it is run from: its `package.json` holds its name. */
  private static get directory(): string {
    const [, program] = process.argv;

    return program === undefined ? process.cwd() : dirname(realpathSync(program));
  }

  private get plugin() {
    const { commands } = this;
    const names = [...new Set(commands.map(({ id }) => id.split(':')[0]!))];

    return {
      name: 'fougere',
      alias: 'fougere',
      commands,
      commandIDs: commands.map(({ id }) => id),
      topics: names.map((name) => ({ name })),
      hooks: {},
      isRoot: false,
      moduleType: 'module',
      pjson: { name: 'fougere', version: '0.0.0', oclif: {} },
      root: import.meta.dirname,
      type: 'core',
      valid: true,
      version: '0.0.0',
      _base: '',
      hasManifest: false,
      options: {},
      commandsDir: undefined,
      load: async () => {},
      findCommand: async (id: string) =>
        commands.find((command) => command.id === id)?.load(),
    };
  }
}
