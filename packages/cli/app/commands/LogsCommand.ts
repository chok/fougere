import type { CallRecord } from '@fougere/core';
import pc from 'picocolors';
import type {
  CallSource,
  CallsView,
} from '../../fronds/analysis/handlers/LogsHandler.js';
import { Command, type Typed } from '../../src/command/Command.js';
import { CallTrees, type CallNode } from '../../src/logs/CallTrees.js';

/** One address that is followed: how far it was read, and the calls that are not over. */
interface Followed extends Pick<CallSource, 'cursor' | 'run'> {
  dropped: number;
  trees: CallTrees;
}

/** `fougere logs`: the calls of every running app of this project, each with those it made. */
export default class LogsCommand extends Command {
  static override readonly example: string = 'fougere logs';

  private static readonly EVERY_MS = 500;

  /** From here a person starts to wait. */
  private static readonly SLOW_MS = 100;

  /** From here a call is told before it is over. */
  private static readonly LATE_MS = 2_000;

  private static readonly NAME_WIDTH = 30;

  private readonly followed = new Map<string, Followed>();

  private static clock(at: number): string {
    return new Date(at).toTimeString().slice(0, 8);
  }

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
    const since = Object.fromEntries(
      [...this.followed].map(([url, { cursor, run }]) => [url, { cursor, run }]),
    );

    return this.ask<CallsView>('logs', { ...typed, since });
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
      const known = this.followed.get(url);
      const isSameRun = known?.run === run;
      const trees = known?.trees ?? new CallTrees();
      if (!isSameRun) trees.clear();
      const lost = dropped - (isSameRun ? (known?.dropped ?? 0) : 0);
      if (lost > 0)
        this.ui.warn(
          `${url} missed ${lost} call${lost > 1 ? 's' : ''}: more came than it keeps`,
        );
      this.followed.set(url, { cursor, run, dropped, trees });

      const source = sources.length > 1 ? new URL(url).port || url : undefined;
      for (const node of trees.take(calls.filter((call) => call.source === url)))
        this.ui.line(this.lines(node, source).join('\n'));
      for (const { address, operation } of trees.late(LogsCommand.LATE_MS))
        this.ui.line(
          pc.dim(
            `${source ? `${source.padEnd(5)} ` : ''}${LogsCommand.clock(Date.now())}  ${address}.${operation} is still running`,
          ),
        );
    }
  }

  /** A call from outside is dated, and those it made hang under it. */
  private lines(
    { call, made }: CallNode,
    source: string | undefined,
    depth = 0,
  ): string[] {
    const clock = LogsCommand.clock(call.startedAt);
    const lead = [
      ...(source === undefined ? [] : [source.padEnd(5)]),
      depth === 0 ? clock : ' '.repeat(clock.length),
    ].join(' ');
    const name =
      `${'  '.repeat(depth)}${call.address}.${call.operation}${call.surface ? `/${call.surface}` : ''}`.padEnd(
        LogsCommand.NAME_WIDTH,
      );
    const took = `${call.ms}ms`.padStart(9);

    return [
      [
        pc.dim(lead),
        depth === 0 ? pc.bold(name) : name,
        call.ms! >= LogsCommand.SLOW_MS ? pc.yellow(took) : pc.dim(took),
        this.outcome(call, depth),
      ]
        .join('  ')
        .trimEnd(),
      ...(call.refusal?.at
        ? [
            `${' '.repeat(lead.length + LogsCommand.NAME_WIDTH + took.length + 6)}${pc.dim(`${call.refusal.at}  #${call.refusal.trackingId}`)}`,
          ]
        : []),
      ...made.flatMap((node) => this.lines(node, source, depth + 1)),
    ];
  }

  private outcome(
    { status, refusal, statements, isAnnounced, route }: CallRecord,
    depth: number,
  ): string {
    const notes = pc.dim(
      [
        isAnnounced ? 'announced' : '',
        route === 'remote' ? 'in another process' : '',
        statements ? `${statements} quer${statements > 1 ? 'ies' : 'y'}` : '',
      ]
        .filter(Boolean)
        .join(', '),
    );
    if (!refusal) return depth === 0 ? `${pc.green('ok')}  ${notes}` : notes;

    const reason =
      refusal.fields?.map(({ path, message }) => `${path}: ${message}`).join(', ') ??
      (status === 'failed' ? `${refusal.code}: ${refusal.message}` : refusal.message);

    return `${status === 'failed' ? pc.red('failed') : pc.yellow('refused')}  ${reason}`;
  }
}
