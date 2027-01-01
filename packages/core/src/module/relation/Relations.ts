import { lowerFirst, Role, Shapes, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from '../../descriptor/EntityEntry.js';
import type { Diagnostic } from '../../diagnostic.js';
import type { TargetLock } from '../../extension/TargetLock.js';
import { binding } from '../../slots.js';
import type { Journal } from '../../wire/Journal.js';
import type { Dependent } from './Dependent.js';
import type { Peer } from './Peer.js';
import type { RelationCheck } from './RelationCheck.js';
import type { Releasing, Rows } from './Release.js';
import type { RowHosts } from './RowHosts.js';
import { targetOf } from './targetOf.js';

interface Reference {
  entity: string;
  field: string;
  role: Role;
}

/**
 * Which rows name which, and who holds each `ref()`: the source it lives in, this process, or nobody.
 *
 * Documented: [entities](https://fougere.dev/docs/concepts/entity).
 */
export class Relations implements Releasing {
  constructor(private readonly rowHosts: RowHosts) {}

  /** `set null` on a field that may not hold one — refused where the FIELD is, not in `ref()`. */
  static unwritableNulls({
    entityClass,
    name,
    filePath,
  }: Pick<EntityEntry, 'entityClass' | 'name' | 'filePath'>): Diagnostic[] {
    return Object.entries(entityClass.getFields())
      .filter(
        ([, field]) =>
          new Role(field).relation?.onDelete === 'set null' &&
          !Shapes.isNullable(field.shape),
      )
      .map(([field]) => ({
        severity: 'blocking',
        code: 'on-delete-null-refused',
        filePath,
        subject: `${name}.${field}`,
        message:
          `${name}.${field} has onDelete: 'set null', but it cannot be null. ` +
          "Wrap it in optional(), or use onDelete: 'cascade'.",
      }));
  }

  /** Every `ref()` of an entity, each knowing whether the database keeps it. */
  checksOf(name: string, schema: SchemaView): RelationCheck[] {
    return Object.entries(schema.getFields()).flatMap(([field, declared]) => {
      const role = new Role(declared);

      return role.relation?.kind === 'one' && role.relation?.to()?.name
        ? [
            this.checkOf(
              { entity: name, field, role },
              lowerFirst(role.relation?.to().name),
            ),
          ]
        : [];
    });
  }

  ready(): Promise<void> {
    return this.rowHosts.readReferences();
  }

  /** The references a source promises to keep and whose table does not: read before each write instead. */
  brokenPromises(): Diagnostic[] {
    const missing = [...this.rowHosts.entities()]
      .filter(([name]) => this.rowHosts.hostedHere(name))
      .flatMap(([name, schema]) =>
        this.checksOf(name, schema)
          .filter(
            ({ field, target }) =>
              this.isPromised(name, target) &&
              !this.hasForeignKey(this.referenceOf(name, field), target),
          )
          .map(({ field, target }) => `${name}.${field} → ${target}`),
      );
    if (missing.length === 0) return [];

    return [
      {
        severity: 'warning',
        code: 'reference-not-in-database',
        subject: missing.join(', '),
        message:
          'The table was there before the reference, or says something else of a deletion, so the database does not keep it as the entity states. ' +
          'Fougere does, with a read before each write. Create the foreign key by hand to spare it.',
      },
    ];
  }

  /** The rows that name an entity's and that no foreign key takes care of, with what becomes of them. */
  dependentsOf(target: string): Dependent[] {
    return this.referencesTo(target)
      .filter((reference) => !this.isKeyed(reference, target))
      .map((reference) => this.dependentOf(reference));
  }

  /** Every row that names an entity's, a foreign key's included — what a release asks before anything moves. */
  namersOf(target: string): Dependent[] {
    return this.referencesTo(target).map((reference) => this.dependentOf(reference));
  }

  rowsOf(entity: string, field?: string): Rows | undefined {
    return this.rowHosts.storageOf(entity, field);
  }

  schemaOf(entity: string): SchemaView | undefined {
    return this.rowHosts.entities().get(entity);
  }

  peersNaming(entity: string): Promise<readonly Peer[]> {
    return this.rowHosts.peersNaming(entity);
  }

  journal(entity: string): Journal | undefined {
    return this.rowHosts.journal(entity);
  }

  async whileDeleting<R>(
    { entity: namer, field }: Pick<Dependent, 'entity' | 'field'>,
    target: string,
    keys: readonly unknown[],
    read: (rows: Rows) => Promise<R>,
  ): Promise<{ answer: R; leaving: readonly string[] }> {
    const lock = binding.current() ? undefined : this.lockBetween(namer, target);
    if (!lock)
      return {
        answer: await read(this.rowHosts.storageOf(namer, field) as unknown as Rows),
        leaving: [],
      };

    const leaving = keys.map((key) => targetOf(target, key));
    const answer = await lock.whileDeleting(leaving, (factory) =>
      read(factory(this.schemaOf(namer)!, namer) as unknown as Rows),
    );

    return { answer, leaving };
  }

  async forget(targets: readonly string[]): Promise<void> {
    for (const lock of this.locks()) await lock.forget(targets);
  }

  /** Every `many()` of these entities whose target declares no `ref()` back. */
  referencesWithoutPeer(entities: readonly EntityEntry[]): Diagnostic[] {
    return entities.flatMap(({ name, entityClass, filePath }) =>
      Object.entries(entityClass.getFields())
        .map(([field, declared]) => ({ field, role: new Role(declared) }))
        .filter(
          ({ role }) =>
            role.relation?.kind === 'many' &&
            role.relation?.to()?.name &&
            !this.isPaired(name, role.relation?.to().name),
        )
        .map(({ field, role }) => ({
          severity: 'blocking',
          code: 'many-without-reference',
          filePath,
          subject: `${name}.${field}`,
          message:
            `${entityClass.name}.${field} is many(${role.relation?.to()!.name}), but no field of ${role.relation?.to()!.name} points back ` +
            `to ${entityClass.name}. Add one on ${role.relation?.to()!.name}: ref(${entityClass.name}).`,
        })),
    );
  }

  /** What no single frond can see about a `ref()`, so it is asked once every frond is installed. */
  uncheckedReferences(checks: readonly RelationCheck[]): Diagnostic[] {
    const unfinishable = this.unfinishable();
    const unlockedChecks = checks
      .filter((check) => check.inAnotherSource && !check.isLocked)
      .map(({ field, target }) => `${field} → ${target}`);

    return [
      ...(unfinishable.length === 0
        ? []
        : [
            {
              severity: 'warning' as const,
              code: 'delete-not-resumed',
              subject: unfinishable.join(', '),
              message:
                'A delete interrupted by a restart will not be finished. Install @fougere/workflow to resume it.',
            },
          ]),
      ...(unlockedChecks.length === 0
        ? []
        : [
            {
              severity: 'warning' as const,
              code: 'reference-not-locked',
              subject: unlockedChecks.join(', '),
              message:
                "The target's rows are in another source, and nothing there makes a write and a delete wait for each other, " +
                'so a row may point to one that was deleted at the same moment. Add lock() of @fougere/lock to platform: to rule it out.',
            },
          ]),
    ];
  }

  private checkOf(reference: Reference, target: string): RelationCheck {
    const { entity: name, field } = reference;

    return {
      field,
      target,
      inAnotherSource: this.rowHosts.sourceOf(name) !== this.rowHosts.sourceOf(target),
      isLocked: this.lockBetween(name, target) !== undefined,
      isKept: () => this.isKeyed(reference, target),
      missing: (keys) => this.missing(target, keys),
    };
  }

  private async missing(
    target: string,
    keys: readonly unknown[],
  ): Promise<readonly unknown[]> {
    const storage = this.rowHosts.storageOf(target);
    if (!storage) return this.rowHosts.peerOf(target)?.missing(target, keys) ?? [];

    const found = await storage.findByKeys(keys.map(String));

    return keys.filter((key) => !found.has(String(key)));
  }

  /** Whether a foreign key holds the pair, and every pair below it: an engine's cascade never passes through the guard. */
  private isKeyed(
    reference: Reference,
    target: string,
    seen = new Set<string>(),
  ): boolean {
    const isHeld = this.hasForeignKey(reference, target);
    if (!isHeld || seen.has(reference.entity)) return isHeld;
    seen.add(reference.entity);

    return this.referencesTo(reference.entity).every((below) =>
      this.isKeyed(below, reference.entity, seen),
    );
  }

  /** Whether the database keeps it, and does of a deletion what the entity says. */
  private hasForeignKey({ entity, field, role }: Reference, target: string): boolean {
    return (
      this.isPromised(entity, target) &&
      this.rowHosts.keepsReference(entity, field, role.relation?.onDelete ?? 'restrict')
    );
  }

  /** Whether one source holds both rows and says it keeps the relation between them. */
  private isPromised(namer: string, target: string): boolean {
    const source = this.rowHosts.sourceOf(namer);

    return (
      source !== undefined &&
      source === this.rowHosts.sourceOf(target) &&
      this.rowHosts.enforces(source, 'relation')
    );
  }

  private referenceOf(entity: string, field: string): Reference {
    return { entity, field, role: new Role(this.schemaOf(entity)!.getFields()[field]!) };
  }

  private isPaired(name: string, target: string): boolean {
    const namer = lowerFirst(target);
    if (!this.rowHosts.hostedHere(namer)) return true;

    return this.referencesTo(lowerFirst(name)).some(({ entity }) => entity === namer);
  }

  private referencesTo(target: string): Reference[] {
    return this.rowHosts
      .relations()
      .edgesTo(target)
      .map(({ from, label }) => ({
        entity: from,
        field: label,
        role: new Role(this.schemaOf(from)!.getFields()[label]!),
      }));
  }

  private dependentOf({ entity, field, role }: Reference): Dependent {
    return { entity, field, onDelete: role.relation?.onDelete ?? 'restrict' };
  }

  /** What arbitrates the two when they live in different sources, absent when nothing does. */
  private lockBetween(namer: string, target: string): TargetLock | undefined {
    const source = this.rowHosts.sourceOf(namer);

    return source !== undefined && source !== this.rowHosts.sourceOf(target)
      ? this.rowHosts.lockIn(source)
      : undefined;
  }

  private locks(): TargetLock[] {
    const sources = [...this.rowHosts.entities()]
      .filter(([name]) => this.rowHosts.hostedHere(name))
      .map(([name, schema]) => ({ schema, source: this.rowHosts.sourceOf(name) }))
      .filter(
        ({ schema, source }) =>
          source !== undefined && this.referencesOtherSource(schema, source),
      )
      .map(({ source }) => source!);

    return [...new Set(sources)]
      .map((source) => this.rowHosts.lockIn(source))
      .filter((lock) => lock !== undefined);
  }

  private referencesOtherSource(schema: SchemaView, source: string | undefined): boolean {
    return Object.values(schema.getFields())
      .map((field) => new Role(field))
      .some(
        (role) =>
          role.relation?.kind === 'one' &&
          this.rowHosts.sourceOf(lowerFirst(role.relation?.to()?.name ?? '')) !== source,
      );
  }

  private unfinishable(): string[] {
    if (this.rowHosts.journal('') !== undefined) return [];

    return [...this.rowHosts.entities().keys()].flatMap((target) =>
      this.dependentsOf(target)
        .filter(({ onDelete }) => onDelete !== 'restrict')
        .map(
          ({ entity, field, onDelete }) => `${entity}.${field} → ${target} (${onDelete})`,
        ),
    );
  }
}
