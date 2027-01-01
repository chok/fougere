import { ConflictError, LockedError } from '@fougere/error';
import { FieldSet, type SchemaView } from '@fougere/schema';
import type { Dependent } from './Dependent.js';
import type { Journal } from '../../wire/Journal.js';
import { ambient, binding } from '../../slots.js';
import { BrokenReferenceError } from '../../storage/BrokenReferenceError.js';
import { targetOf } from './targetOf.js';

/** The gestures a release reaches a dependent's rows through. */
export interface Rows {
  findAllByKeys(
    field: string,
    keys: readonly string[],
  ): Promise<Map<string, Record<string, unknown>[]>>;
  update(id: string, patch: Record<string, unknown>): Promise<unknown>;
  delete(id: string): Promise<boolean>;
}

/** What a release asks across, of one process holding rows this one names. */
export interface ReleasePeer {
  /** Refuse as a release would, answered with the targets that are leaving from then on. */
  refuses(
    entity: string,
    key: unknown,
    visited: readonly string[],
  ): Promise<readonly string[]>;
  release(entity: string, key: unknown, visited: readonly string[]): Promise<void>;
  forget(targets: readonly string[]): Promise<void>;
}

/** What the guard hands a release: who depends on an entity, and how to reach their rows. */
export interface Releasing {
  /** Resolves once what the databases keep themselves is known. */
  ready?(): Promise<void>;
  dependentsOf(entity: string): readonly Dependent[];
  namersOf(entity: string): readonly Dependent[];
  /** Through the view of the entity that declares `field`, when several fronds share its table. */
  rowsOf(entity: string, field?: string): Rows | undefined;
  schemaOf(entity: string): SchemaView | undefined;
  journal(entity: string): Journal | undefined;
  /** The other processes holding rows that may name an entity's. */
  peersNaming(entity: string): Promise<readonly ReleasePeer[]>;
  /** Reads `namer`'s rows naming these keys of `target`, which no write may name from then on where something can arbitrate; answers those. */
  whileDeleting<R>(
    namer: Pick<Dependent, 'entity' | 'field'>,
    target: string,
    keys: readonly unknown[],
    read: (rows: Rows) => Promise<R>,
  ): Promise<{ answer: R; leaving: readonly string[] }>;
  /** The release of these targets is over, in every source of this process that kept them. */
  forget(targets: readonly string[]): Promise<void>;
}

/**
 * One deletion under way: every refusal is asked first, then the rows that name the key are taken out or emptied, deepest first.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export class Release {
  private static readonly running = ambient.slot<Set<string>>('released');

  /** The releases it is part of, itself included: what stops two processes from asking each other forever. */
  private readonly trail: readonly string[];

  /** True when this process is asked again for a release it already takes part in: it walks its own rows and asks nobody. */
  private readonly isAskedAgain: boolean;

  /** The rows no write may name from now on. */
  private readonly leaving: string[] = [];

  /** The processes it asked, which are told once it is over. */
  private readonly asked = new Set<ReleasePeer>();

  private seen = new Set<string>();

  constructor(
    private readonly relations: Releasing,
    private readonly entity: string,
    private readonly key: unknown,
    visited: readonly string[] = [],
  ) {
    const target = targetOf(entity, key);
    this.isAskedAgain = visited.includes(target);
    this.trail = this.isAskedAgain ? visited : [...visited, target];
  }

  /** True when a release of this row is already under way in this async context, which deletes it itself. */
  static isRunning(entity: string, key: unknown): boolean {
    return Release.running.current()?.has(targetOf(entity, key)) ?? false;
  }

  /** Releases what names the row, then runs `deleteRow`, which takes out the row itself. */
  async run(deleteRow?: () => Promise<unknown>): Promise<void> {
    await this.relations.ready?.();
    if (!this.isAskedAgain && !(await this.isOneStatement())) await this.refuse();
    const journal = await this.openJournal();

    try {
      await this.releaseNamers();
    } catch (stopped) {
      if (this.isDecided(stopped)) {
        await this.clearLeavingMarks();
        await journal?.close(this.entity, String(this.key));
      } else await journal?.leave(this.entity, String(this.key));
      throw stopped;
    }

    try {
      await deleteRow?.();
    } catch (stopped) {
      const refusal = await this.explained(stopped);
      if (this.isDecided(refusal)) await journal?.close(this.entity, String(this.key));
      else await journal?.leave(this.entity, String(this.key));
      throw refusal;
    }

    await this.clearLeavingMarks();
    await journal?.close(this.entity, String(this.key));
  }

  /** A foreign key refuses without a name: what still names the row is read, outside the transaction it ended. */
  private async explained(stopped: unknown): Promise<unknown> {
    if (!(stopped instanceof BrokenReferenceError) || binding.current()) return stopped;
    try {
      await this.refuse();
      await this.clearLeavingMarks();

      return stopped;
    } catch (refusal) {
      return this.isDecided(refusal) ? refusal : stopped;
    }
  }

  /** Asks the whole tree and every peer what would refuse it while nothing moves; answers the rows leaving from then on. */
  async refuse(): Promise<readonly string[]> {
    await this.relations.ready?.();
    this.seen = new Set(this.trail);

    try {
      if (!this.isAskedAgain) await this.refusePeers(this.entity, this.key);
      await this.refuseBelow(this.entity, [this.key]);
    } catch (refusal) {
      await this.clearLeavingMarks();
      throw refusal;
    }

    return this.leaving;
  }

  private async releaseNamers(): Promise<void> {
    if (!this.isAskedAgain) await this.releasePeers(this.entity, this.key);

    this.seen = new Set([...(Release.running.current() ?? []), ...this.trail]);
    await Release.running.within(this.seen, () =>
      this.releaseBelow(this.entity, [this.key]),
    );
  }

  private async refuseBelow(entity: string, keys: readonly unknown[]): Promise<void> {
    for (const dependent of this.relations.namersOf(entity)) {
      if (!this.relations.rowsOf(dependent.entity, dependent.field)) {
        for (const key of this.outsideTrail(entity, keys))
          await this.refusePeers(entity, key);
        continue;
      }

      const { answer: naming, leaving } = await this.relations.whileDeleting(
        dependent,
        entity,
        keys,
        async (rows) => {
          if (dependent.onDelete === 'set null') return [];
          const found = await this.rowsNaming(rows, dependent, keys);
          if (dependent.onDelete === 'restrict') this.refuseNamed(dependent, found);

          return found;
        },
      );
      this.leaving.push(...leaving);
      if (dependent.onDelete !== 'cascade') continue;

      const below = this.unseenKeys(dependent.entity, naming);
      if (below.length > 0) await this.refuseBelow(dependent.entity, below);
    }
  }

  private async releaseBelow(entity: string, keys: readonly unknown[]): Promise<void> {
    const dependents = this.relations.dependentsOf(entity);

    for (const dependent of dependents.filter((one) => one.onDelete === 'restrict')) {
      const rows = this.relations.rowsOf(dependent.entity, dependent.field);
      if (rows) this.refuseNamed(dependent, await this.rowsNaming(rows, dependent, keys));
    }

    for (const dependent of dependents.filter((one) => one.onDelete !== 'restrict')) {
      await this.releaseDependent(entity, dependent, keys);
    }
  }

  private async releaseDependent(
    entity: string,
    dependent: Dependent,
    keys: readonly unknown[],
  ): Promise<void> {
    const rows = this.relations.rowsOf(dependent.entity, dependent.field);
    if (!rows) {
      for (const key of this.outsideTrail(entity, keys))
        await this.releasePeers(entity, key);

      return;
    }

    const naming = await this.rowsNaming(rows, dependent, keys);
    if (naming.length === 0) return;

    if (dependent.onDelete === 'set null') {
      const primary = this.primaryOf(dependent.entity);
      for (const row of naming)
        await rows.update(String(row[primary]), { [dependent.field]: null });

      return;
    }

    const below = this.unseenKeys(dependent.entity, naming);
    await this.releaseBelow(dependent.entity, below);
    for (const key of below) await rows.delete(String(key));
  }

  private async refusePeers(entity: string, key: unknown): Promise<void> {
    for (const peer of await this.relations.peersNaming(entity)) {
      this.asked.add(peer);
      this.leaving.push(...(await peer.refuses(entity, key, this.trail)));
    }
  }

  private async releasePeers(entity: string, key: unknown): Promise<void> {
    for (const peer of await this.relations.peersNaming(entity))
      await peer.release(entity, key, this.trail);
  }

  private async clearLeavingMarks(): Promise<void> {
    if (this.leaving.length === 0) return;

    await this.relations.forget(this.leaving);
    for (const peer of this.asked) await peer.forget(this.leaving);
  }

  private async openJournal(): Promise<Journal | undefined> {
    const journal = this.isAskedAgain ? undefined : this.relations.journal(this.entity);
    if (!journal || (await journal.open(this.entity, String(this.key))) !== 'busy')
      return journal;

    throw new LockedError(
      `Another process is releasing ${this.entity} ${JSON.stringify(this.key)}. ` +
        'Retry once it finishes, or once its lease runs out.',
    );
  }

  private async rowsNaming(
    rows: Rows,
    dependent: Dependent,
    keys: readonly unknown[],
  ): Promise<Record<string, unknown>[]> {
    const found = await rows.findAllByKeys(dependent.field, keys.map(String));

    return [...found.values()].flat();
  }

  private refuseNamed({ entity, field }: Dependent, naming: readonly unknown[]): void {
    if (naming.length === 0) return;

    throw new ConflictError(
      `${naming.length} ${entity} row(s) still point to this one through ${field}. ` +
        `Delete them first, or set onDelete on ${entity}.${field} ('cascade' or 'set null').`,
    );
  }

  /** The keys of these rows it has not come across yet, each seen from now on. */
  private unseenKeys(
    entity: string,
    rows: readonly Record<string, unknown>[],
  ): unknown[] {
    const primary = this.primaryOf(entity);

    return rows
      .map((row) => row[primary])
      .filter((key) => {
        const target = targetOf(entity, key);
        const isNew = !this.seen.has(target);
        this.seen.add(target);

        return isNew;
      });
  }

  private outsideTrail(entity: string, keys: readonly unknown[]): unknown[] {
    return keys.filter((key) => !this.trail.includes(targetOf(entity, key)));
  }

  private primaryOf(entity: string): string {
    const schema = this.relations.schemaOf(entity);

    return (schema && new FieldSet(schema.getFields()).primary) ?? 'id';
  }

  /** Nothing to ask and nobody to ask it to: the row goes in one statement. */
  private async isOneStatement(): Promise<boolean> {
    return (
      this.relations.dependentsOf(this.entity).length === 0 &&
      (await this.relations.peersNaming(this.entity)).length === 0
    );
  }

  /** A refusal is an answer, and asking again would give the same; anything else is an interruption to resume. */
  private isDecided(stopped: unknown): boolean {
    return stopped instanceof ConflictError;
  }
}
