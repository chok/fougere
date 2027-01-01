import {
  CARRIES_LINE,
  DispatchTransition,
  runningCall,
  Sources,
  type App,
  type Call,
  type CallPage,
  type LogRecord,
} from '@fougere/core';
import { CallRing } from './ring/CallRing.js';
import { LineRing } from './ring/LineRing.js';
import { StatementRing } from './ring/StatementRing.js';
import { FrondCrossings } from './shape/FrondCrossings.js';

/** What one app did since it started: its calls, and what each wrote and asked the database. */
export class Recording {
  readonly calls: CallRing;

  readonly lines = new LineRing();

  readonly statements = new StatementRing();

  readonly crossings: FrondCrossings;

  private readonly releases: (() => void)[] = [];

  constructor(
    private readonly app: App,
    max?: number,
  ) {
    this.calls = new CallRing(app, max);
    this.crossings = new FrondCrossings(app);
  }

  async start(): Promise<void> {
    this.releases.push(
      this.app.observe((transition) => {
        if (
          transition instanceof DispatchTransition &&
          !CARRIES_LINE.has(transition.call.address.address)
        )
          this.dispatch(transition);
      }),
    );
    await this.readStatements();
  }

  stop(): void {
    for (const release of this.releases.splice(0)) release();
  }

  line(line: LogRecord, call: Call | undefined): void {
    if (call && this.isAboutCall(line, call)) return;
    this.lines.record(line, this.calls.idOf(call));
  }

  /** What a reader has not seen, as `rpc.calls` answers it. */
  page(cursor: number, run?: string): CallPage {
    const { entries, ...page } = this.calls.since(cursor, run);

    return { calls: entries, ...page, inFlight: this.app.inFlight() };
  }

  /** `log()` says in the terminal that a call began and ended, which the call says here. */
  private isAboutCall(
    { message }: LogRecord,
    { address: { address, operation, surface } }: Call,
  ): boolean {
    const implementation = this.app
      .operationsFor(address, surface)
      ?.get(operation)?.implementation;
    const name = `${implementation?.className}.${implementation?.method}`;

    return (
      message === name ||
      message.startsWith(`${name} (`) ||
      message.startsWith(`${name} refused `) ||
      message.startsWith(`${name} ←`)
    );
  }

  private dispatch(transition: DispatchTransition): void {
    this.calls.record(transition);
    this.crossings.record(transition);
  }

  /**
   * A statement is told to every app of the process: the one whose call waits for it keeps it.
   * Loading the adapter would register its engines, so a project that has not imported it is left without.
   */
  private async readStatements(): Promise<void> {
    if (!Sources.find('sqlite')) return;
    const sql = await import('@fougere/adapter-sql').catch(() => undefined);
    if (!sql) return;

    this.releases.push(
      sql.onQuery((statement) => {
        const call = runningCall.current();
        const id = this.calls.idOf(call);
        if (call !== undefined && id === undefined) return;
        this.calls.addStatement(call);
        this.statements.record(statement, id);
      }),
    );
  }
}
