import { createAppRunner, type App } from '@fougere/core';
import { Project } from '@fougere/core/node';
import type { Ui } from '../terminal/Ui.js';

export type Typed = Record<string, unknown>;

/** What `app/commands/<Name>Command.ts` holds: how one command asks, and what it prints. */
export abstract class Command {
  /** Whether it runs what `fougere build` wrote, so no loader for the project's TypeScript is installed. */
  static readonly runsBuild: boolean = false;

  /** Whether its flags are those of what it runs, which it reads itself. */
  static readonly readsFlags: boolean = false;

  /** Whether it is about a project, and refuses outside one. */
  static readonly readsProject: boolean = true;

  /** The command as one would type it, for its help. */
  static readonly example: string | undefined = undefined;

  /** What a person has no use for, left out of its help. */
  static readonly hidden: readonly string[] = [];

  constructor(
    protected readonly app: App,
    protected readonly ui: Ui,
  ) {}

  /** Throwing is how a command refuses: the message is printed and the process exits 1. */
  abstract run(typed: Typed): Promise<void>;

  /** Prints a help of its own for the word typed after it, or answers `false`. */
  async help(_word: string): Promise<boolean> {
    return false;
  }

  /** The project around the directory the command is typed in. */
  protected projectRoot(): string {
    return Project.around(process.cwd()).root;
  }

  /** Calls an operation with what was typed, less the flags that only say how to print its answer, `--json` for one. */
  protected async ask<T>(address: string, typed: Typed, op = 'execute'): Promise<T> {
    const taken = this.app.operationsFor(address)?.get(op)?.input?.getFields() ?? {};
    const flags = (await this.app.schemaFor(address)).getFields();
    const input = Object.fromEntries(
      Object.entries(typed).filter(([name]) => name in taken || !(name in flags)),
    );

    return (await createAppRunner(this.app)(
      { address, op },
      { params: {}, query: {}, input, state: {} },
    )) as T;
  }
}
