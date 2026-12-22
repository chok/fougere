import { ambient } from '#ambient';
import type { SchemaView } from '@fougere/schema';
import { frame } from '../../slots.js';
import type { Storage } from '../../storage/Storage.js';
import type { StorageFactory } from '../../storage/StorageFactory.js';
import { FrameRows } from './FrameRows.js';
import type { FrameMember, FrameWorld } from './FrameWorld.js';
import { StorageRecorder } from './StorageRecorder.js';
import { UndoJournal } from './UndoJournal.js';

type Work<R> = (entities: never) => Promise<R>;

/** What a class asking for `Transaction<[Account, Ledger]>` is handed: writes that stand or fall as one. */
export class TransactionFrame {
  private readonly sources: ReadonlySet<string>;

  /** The one source that can run it in a transaction; without one, each write is taken back by hand. */
  private readonly transacting: string | undefined;

  constructor(
    private readonly key: string,
    private readonly members: readonly FrameMember[],
    private readonly world: FrameWorld,
  ) {
    this.sources = new Set(members.map((member) => this.sourceOf(member)));
    this.transacting = this.transactingSource();
  }

  run<R>(work: Work<R>): Promise<R> {
    const { transacting } = this;

    return ambient.enterFrame(this.key, () =>
      (transacting === undefined ? this.compensate(work) : this.transact(transacting, work)));
  }

  /** What the boot says of it. */
  describe(): string {
    if (this.transacting !== undefined) return `${this.key} — transaction, source '${this.transacting}'`;

    const why = this.sources.size > 1
      ? this.members.map((member) => `${member.name} in '${this.sourceOf(member)}'`).join(', ')
      : 'this storage hands out no transaction';

    return `${this.key} — compensated: ${why} — no isolation`;
  }

  private transact<R>(source: string, work: Work<R>): Promise<R> {
    return this.world.sources.transacted!(source, (factory) => this.within(factory, this.world.rowsOf, work));
  }

  private async compensate<R>(work: Work<R>): Promise<R> {
    const journal = new UndoJournal();
    const recorded = (member: FrameMember, realization: Storage) =>
      this.world.rowsOf(member, new StorageRecorder(member.name, member.schema, journal).record(realization));

    try {
      return await this.within(this.world.storageFactory!, recorded, work);
    } catch (cause) {
      return journal.undo(cause, this.world.log);
    }
  }

  private within<R>(factory: StorageFactory, rowsOf: FrameWorld['rowsOf'], work: Work<R>): Promise<R> {
    const rows = new FrameRows(this.key, this.members, this.tables(), (member) => rowsOf(member, factory(member.schema, member.name)));

    return frame.within(rows, () => work(rows.handed() as never));
  }

  /** Each member with its whole table, which a deletion reads. */
  private tables(): Map<string, FrameMember> {
    const tableOf = ({ name, schema }: FrameMember): SchemaView => this.world.entityByName.get(name) ?? schema;

    return new Map(this.members.map((member) => [member.name, { ...member, schema: tableOf(member) }]));
  }

  private sourceOf({ name }: FrameMember): string {
    return this.world.sources.sourceOf?.(name) ?? 'default';
  }

  private transactingSource(): string | undefined {
    const [source, ...others] = this.sources;
    if (!this.world.sources.transacted || source === undefined || others.length > 0) return undefined;

    return this.world.sources.transacts?.(source) ?? true ? source : undefined;
  }
}
