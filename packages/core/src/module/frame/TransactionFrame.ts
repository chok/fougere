import type { SchemaView } from '@fougere/schema';
import type { Logger } from '../../builtin/Logger.js';
import type { SourceRouting } from '../../extension/SourceRouting.js';
import { binding, type BoundRows } from '../../slots.js';
import type { Storage } from '../../storage/Storage.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import { StorageWrite } from '../../storage/StorageWrite.js';
import { StorageRecorder } from './StorageRecorder.js';
import { UndoJournal } from './UndoJournal.js';

type Work<R> = (entities: never) => Promise<R>;

/** An entity a `Transaction` lists, and its rows as its own frond hands them out. */
export interface FrameMember {
  name: string;
  frond: string;
  rows(): Storage;
}

/** What a class asking for `Transaction<[Account, Ledger]>` is handed: writes that stand or fall as one. */
export class TransactionFrame {
  private readonly sources: ReadonlySet<string>;

  /** The one source that can run it in a transaction; without one, each write is taken back by hand. */
  private readonly transacting: string | undefined;

  private readonly lists: ReadonlySet<string>;

  private storages: readonly Storage[] | undefined;

  constructor(
    private readonly key: string,
    private readonly members: readonly FrameMember[],
    private readonly options: SourceRouting & { storageFactory?: StorageFactory },
    private readonly log: Logger,
  ) {
    this.lists = new Set(members.map(({ name }) => name));
    this.sources = new Set(members.map(({ name }) => this.sourceOf(name)));
    this.transacting = this.transactingSource();
  }

  async run<R>(work: Work<R>): Promise<R> {
    const outer = binding.current()?.transaction;
    if (outer) {
      throw new Error(
        `${this.key} is opened inside ${outer.key}, which would hang. Use one Transaction that lists every entity of both.`,
      );
    }

    return this.transacting === undefined
      ? this.compensate(work)
      : this.transact(this.transacting, work);
  }

  describe(): string {
    if (this.transacting !== undefined)
      return `${this.key} — transaction, source '${this.transacting}'`;

    const why =
      this.sources.size > 1
        ? this.members.map(({ name }) => `${name} in '${this.sourceOf(name)}'`).join(', ')
        : 'this storage hands out no transaction';

    return `${this.key} — compensated: ${why} — no isolation`;
  }

  /** Every entity of the source is read inside it, listed or not: the source may have no other connection to read from. */
  private transact<R>(source: string, work: Work<R>): Promise<R> {
    return this.options.transacted!(source, (factory) =>
      this.within(
        (entity, schema) =>
          this.sourceOf(entity) === source ? factory(schema, entity) : undefined,
        work,
      ),
    );
  }

  private async compensate<R>(work: Work<R>): Promise<R> {
    const journal = new UndoJournal();
    const recorded = (entity: string, schema: SchemaView) =>
      this.lists.has(entity)
        ? new StorageRecorder(entity, schema, journal).record(
            this.options.storageFactory!(schema, entity),
          )
        : undefined;

    try {
      return await this.within(recorded, work);
    } catch (cause) {
      return journal.undo(cause, this.log);
    }
  }

  private within<R>(rowsOf: BoundRows['rowsOf'], work: Work<R>): Promise<R> {
    const { key, lists } = this;
    this.storages ??= this.members.map((member) =>
      StorageWrite.around(member.rows(), (write) => binding.handing(() => write.land())),
    );

    return binding.within({ rowsOf, transaction: { key, lists } }, () =>
      work(this.storages as never),
    );
  }

  private sourceOf(entity: string): string {
    return this.options.sourceOf?.(entity) ?? 'default';
  }

  private transactingSource(): string | undefined {
    const [source, ...others] = this.sources;
    if (!this.options.transacted || source === undefined || others.length > 0)
      return undefined;

    return (this.options.transacts?.(source) ?? true) ? source : undefined;
  }
}
