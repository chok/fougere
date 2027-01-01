import { FieldSet, type SchemaView } from '@fougere/schema';
import { dequal } from 'dequal';
import { declares } from '../../extension/Source.js';
import type { Storage } from '../../storage/Storage.js';
import { StorageWrite } from '../../storage/StorageWrite.js';
import type { UndoJournal } from './UndoJournal.js';

type Row = Record<string, unknown>;

/** Notes how to take back each write an entity's storage lands, for a source with no transaction. */
export class StorageRecorder {
  constructor(
    private readonly entity: string,
    private readonly schema: SchemaView,
    private readonly journal: UndoJournal,
  ) {}

  record<T extends object>(storage: T): T {
    if (!StorageWrite.isWritable(storage)) return storage;
    const base = storage as unknown as Storage;

    const recorded = Object.create(storage) as T & Storage;
    const key = this.requirePrimary();
    this.recordCreate(base, recorded, key);
    this.recordUpdate(base, recorded);
    this.recordUpdateByKeys(base, recorded, key);
    this.recordDelete(base, recorded);
    this.recordUpserts(base, recorded, key);

    return recorded;
  }

  private requirePrimary(): string {
    const { primary } = new FieldSet(this.schema.getFields());
    if (primary) return primary;

    throw new Error(
      `${this.entity} has no primary field, so its writes cannot be undone inside a Transaction on this source. Add one: id: primary().`,
    );
  }

  private recordCreate(base: Storage, recorded: Storage, key: string): void {
    const created = (self: unknown, row: Row) => {
      const id = String(row[key]);
      this.journal.record(`create ${this.entity}#${id}`, () =>
        base.delete.call(self, id),
      );
    };

    recorded.create = async function (...args) {
      const row = await base.create.apply(this, args);
      created(this, row);

      return row;
    };

    recorded.createAll = async function (...args) {
      const rows = await base.createAll.apply(this, args);
      for (const row of rows) created(this, row);

      return rows;
    };
  }

  private recordUpdate(base: Storage, recorded: Storage): void {
    const recorder = this;

    recorded.update = async function (...args) {
      const [id, input] = args;
      let patch = typeof input === 'function' ? {} : input;
      if (typeof input === 'function')
        args[1] = async (current) => (patch = await input(current));

      const before = await base.findById.call(this, id);
      const row = await base.update.apply(this, args);
      if (before) recorder.recordUpdated(base, this, id, before, Object.keys(patch), row);

      return row;
    };
  }

  private recordUpdateByKeys(base: Storage, recorded: Storage, key: string): void {
    const recorder = this;

    recorded.updateByKeys = async function (ids, change, ...rest) {
      const patches = new Map<string, Row>();
      const before = await base.findByKeys.call(this, ids);
      const rows = await base.updateByKeys.call(
        this,
        ids,
        async (current) => {
          const patch = await change(current);
          patches.set(String(current[key]), patch);

          return patch;
        },
        ...rest,
      );
      for (const [id, row] of rows) {
        const was = before.get(id);
        if (was)
          recorder.recordUpdated(
            base,
            this,
            id,
            was,
            Object.keys(patches.get(id) ?? {}),
            row,
          );
      }

      return rows;
    };
  }

  /** Puts back the fields an update touched, unless someone else moved them since. */
  private recordUpdated(
    base: Storage,
    self: unknown,
    id: string,
    before: Row,
    touched: readonly string[],
    written: Row,
  ): void {
    this.journal.record(
      `update ${this.entity}#${id} (${touched.join(', ')})`,
      async () => {
        const current = await base.findById.call(self, id);
        if (!current) throw new Error(`${this.entity}#${id} is gone`);

        const moved = touched.filter((field) => !dequal(current[field], written[field]));
        if (moved.length > 0) {
          throw new Error(
            `${this.entity}#${id} was changed by someone else since the Transaction wrote it (${moved.join(', ')}), ` +
              'so it is left as it is',
          );
        }
        await base.update.call(
          self,
          id,
          Object.fromEntries(touched.map((field) => [field, before[field]])),
        );
      },
    );
  }

  private recordDelete(base: Storage, recorded: Storage): void {
    const recorder = this;

    recorded.delete = async function (id) {
      const before = await base.findById.call(this, id);
      const removed = await base.delete.call(this, id);
      if (removed && before)
        recorder.journal.record(`delete ${recorder.entity}#${id}`, () =>
          base.create.call(this, before),
        );

      return removed;
    };
  }

  private recordUpserts(base: Storage, recorded: Storage, key: string): void {
    const recorder = this;

    recorded.upsert = async function (input, ...rest) {
      return recorder.upserting(base, this, [input], key, 'upsert', () =>
        base.upsert.call(this, input, ...rest),
      );
    };
    recorded.upsertAll = async function (inputs, ...rest) {
      return recorder.upserting(base, this, inputs, key, 'upsertAll', () =>
        base.upsertAll.call(this, inputs, ...rest),
      );
    };
  }

  private async upserting<R>(
    base: Storage,
    self: unknown,
    rows: readonly Row[],
    key: string,
    operation: string,
    write: () => Promise<R>,
  ): Promise<R> {
    this.refuseAmbiguous(operation);
    const ids = rows.map((row) => String(row[key]));
    const before = await base.findByKeys.call(self, ids);
    const written = await write();

    this.journal.record(`upsert ${this.entity} (${ids.length} row(s))`, async () => {
      for (const id of ids) {
        const was = before.get(id);
        if (was) await base.update.call(self, id, was);
        else await base.delete.call(self, id);
      }
    });

    return written;
  }

  /** An upsert may land on another row through a unique field, and nothing says which. */
  private refuseAmbiguous(operation: string): void {
    if (!declares(this.schema, 'unique')) return;

    throw new Error(
      `${this.entity}.${operation}() cannot be undone inside a Transaction: ${this.entity} has a unique field besides its key, ` +
        'and this source has no transactions. Use create() or update() instead, or put the entities in one SQL source.',
    );
  }
}
