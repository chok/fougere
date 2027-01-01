import { Command, type Typed } from '../../src/command/Command.js';
import { ShellCompletion } from '../../src/command/ShellCompletion.js';

/** `fougere completion`: the script of the shell named, or of the one running. */
export default class CompletionCommand extends Command {
  static override readonly example: string = 'fougere completion zsh';

  static override readonly readsProject = false;

  async run(typed: Typed): Promise<void> {
    const shell = String(typed.shell || process.env.SHELL?.split('/').at(-1) || 'zsh');
    const completion = new ShellCompletion(this.app);
    if (shell !== 'zsh' && shell !== 'bash')
      throw new Error(`No completion for '${shell}': zsh or bash.`);

    this.ui.line(completion[shell]());
  }
}
