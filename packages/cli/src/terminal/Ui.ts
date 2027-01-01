import { createRequire } from 'node:module';
import pc from 'picocolors';
import { CliPackage } from '../CliPackage.js';

type Clack = typeof import('@clack/prompts');

/**
 * What a command prints: its result on the standard output, and what it says beside it on the error output,
 * so a pipe receives the result alone.
 */
export class Ui {
  private static readonly load = createRequire(import.meta.url);

  /** The questions are loaded when one is asked. */
  private get clack(): Clack {
    return Ui.load('@clack/prompts') as Clack;
  }

  /** The result, as it is. */
  line(text: string): void {
    process.stdout.write(`${text}\n`);
  }

  /** The result as JSON, a `Map` included; nothing when there is none. */
  json(value: unknown): void {
    if (value !== undefined) this.line(Ui.jsonOf(value));
  }

  static jsonOf(value: unknown): string {
    return JSON.stringify(
      value,
      (_key, one) => (one instanceof Map ? Object.fromEntries(one) : one),
      2,
    );
  }

  /** Several lines under a title. */
  section(text: string, title: string): void {
    this.line(`\n${pc.bold(title)}\n${text}`);
  }

  step(text: string): void {
    this.line(`${pc.green('◇')}  ${this.under(text)}`);
  }

  success(text: string): void {
    this.line(`${pc.green('◆')}  ${this.under(text)}`);
  }

  info(text: string): void {
    this.line(`${pc.blue('●')}  ${this.under(text)}`);
  }

  warn(text: string): void {
    this.line(`${pc.yellow('▲')}  ${this.under(text)}`);
  }

  /** What explains a result, never part of it. */
  aside(text: string): void {
    process.stderr.write(`${pc.dim(text)}\n`);
  }

  /** The same beside the result, which a pipe does not receive. */
  caution(text: string): void {
    process.stderr.write(`${pc.yellow('▲')}  ${this.under(text)}\n`);
  }

  error(text: string): void {
    process.stderr.write(`${pc.red('■')}  ${this.under(text)}\n`);
  }

  intro(): void {
    this.clack.intro(`${pc.green('Fougere')} ${pc.dim(CliPackage.version)}`);
  }

  outro(text: string): void {
    this.clack.outro(pc.green(text));
  }

  cancel(text = 'Cancelled.'): never {
    this.clack.cancel(pc.dim(text));
    process.exit(0);
  }

  async confirm(options: { message: string; initialValue?: boolean }): Promise<boolean> {
    return this.orCancel(await this.clack.confirm(options));
  }

  async select(options: {
    message: string;
    options: { value: string; label?: string; hint?: string }[];
    initialValue?: string;
  }): Promise<string> {
    return this.orCancel(
      (await this.clack.select(options as Parameters<Clack['select']>[0])) as
        | string
        | symbol,
    );
  }

  spinner(text: string): {
    update: (text: string) => void;
    stop: (text: string) => void;
  } {
    const spinner = this.clack.spinner();
    spinner.start(text);

    return {
      update: (next) => spinner.message(next),
      stop: (last) => spinner.stop(last),
    };
  }

  private orCancel<T>(answer: T | symbol): T {
    return this.clack.isCancel(answer) ? this.cancel() : answer;
  }

  /** The lines after the first, aligned under it. */
  private under(text: string): string {
    return text.replaceAll('\n', '\n   ');
  }
}
