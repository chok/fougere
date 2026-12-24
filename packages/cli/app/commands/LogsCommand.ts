import type { CallRecord } from '@fougere/core';
import pc from 'picocolors';
import type { CallSource, CallsView } from '../../fronds/analysis/handlers/LogsHandler.js';
import { Command, type Typed } from '../../src/command/Command.js';

/** `fougere logs`: the call log of every running app of this project, followed. */
export default class LogsCommand extends Command {
  static override readonly example: string = 'fougere logs';

  private static readonly EVERY_MS = 500;

  private static readonly ROUTE = { local: pc.green, remote: pc.cyan, system: pc.magenta } as const;

  /** Where the next reading of each address starts. */
  private readonly cursors: Record<string, Pick<CallSource, 'cursor' | 'run'>> = {};

  /** The calls each address lost before this read them. */
  private readonly dropped: Record<string, number> = {};

  async run(typed: Typed): Promise<void> {
    const first = await this.view(typed);
    if (typed.json === true) return this.ui.json(first);

    this.announce(first);
    for (let view = first; ; view = await this.view(typed)) {
      this.follow(view);
      await new Promise((wake) => setTimeout(wake, LogsCommand.EVERY_MS));
    }
  }

  private view(typed: Typed): Promise<CallsView> {
    return this.ask<CallsView>('logs', { ...typed, since: this.cursors });
  }

  private announce(view: CallsView): void {
    for (const { url, fronds, refusal } of view.sources) {
      const name = fronds ? `${pc.bold(fronds.join(', '))} ${pc.dim(url)}` : pc.bold(url);
      if (refusal) this.ui.warn(`${name} — ${refusal}`);
      else this.ui.step(`following ${name}`);
    }
    this.ui.aside('Ctrl-C to stop.');
  }

  private follow({ sources, calls }: CallsView): void {
    for (const { url, cursor, run, dropped } of sources) {
      const lost = dropped - (run === this.cursors[url]?.run ? this.dropped[url] ?? 0 : 0);
      if (lost > 0) this.ui.warn(`${url} missed ${lost} call(s): its buffer is too small for this traffic`);
      this.cursors[url] = { cursor, run };
      this.dropped[url] = dropped;
    }
    for (const call of calls) this.ui.line(this.describe(call, sources.length > 1));
  }

  private describe(call: CallRecord & { source: string }, isOneOfSeveral: boolean): string {
    const { source, frond = '—', address, operation, surface, route, ms, trace } = call;

    return [
      isOneOfSeveral ? pc.dim((new URL(source).port || source).padEnd(5)) : '',
      pc.dim(frond.padEnd(9)),
      pc.bold(`${address}.${operation}${surface ? `/${surface}` : ''}`.padEnd(22)),
      route ? (LogsCommand.ROUTE[route] ?? pc.dim)(route.padEnd(9)) : pc.red('unrouted'.padEnd(9)),
      pc.dim((ms === undefined ? '' : `${ms}ms`).padStart(7)),
      this.statusOf(call),
      trace ? pc.dim(trace.slice(3, 11)) : '',
    ].filter(Boolean).join(' ');
  }

  private statusOf({ status, refusal }: CallRecord): string {
    if (status === 'failed') return pc.red(refusal?.code ?? 'failed');
    if (status === 'refused') return pc.yellow(refusal?.code ?? 'refused');

    return status === 'ok' ? pc.dim('ok') : pc.cyan('running');
  }
}
