import { ValidationFailedError } from '@fougere/error';
import type { SchemaView } from '@fougere/schema';
import type { App } from '../../boot/App.js';
import type { Assembly } from '../../boot/Assembly.js';
import { Module, type EntityRows } from '../../boot/Module.js';
import type { EntityEntry } from '../../descriptor/EntityEntry.js';
import { binding } from '../../slots.js';
import type { Storage } from '../../storage/Storage.js';
import { AppRowHosts } from './AppRowHosts.js';
import { RelationGuard, type Holding } from './RelationGuard.js';
import { RelationReadings } from './RelationReadings.js';
import { Relations } from './Relations.js';

/** `ref()` and `many()`: kept in front of the rows where no foreign key does, and checked once every frond is installed. */
export class RelationModule extends Module {
  static override readonly keeps = 'relation';

  private readonly rowHosts: AppRowHosts;

  private readonly relations: Relations;

  private readonly guards = new Map<SchemaView, RelationGuard>();

  constructor(assembly: Assembly) {
    super(assembly);
    const { membership, targetLocks, options } = assembly;
    const locks = targetLocks?.open(options);

    this.rowHosts = new AppRowHosts({
      ...assembly,
      storageOf: (entity, field) => membership.storageFor(entity, field),
      journal: () => membership.journal(),
      lockIn: (source) => locks?.in(source),
    });
    this.relations = new Relations(this.rowHosts);
  }

  override rows({ name, schema }: EntityRows, inner: Storage): Storage {
    const known =
      this.guards.get(schema) ??
      new RelationGuard(
        name,
        this.relations.checksOf(name, schema),
        this.relations,
        this.holdingOf(name),
      );
    this.guards.set(schema, known);

    return known.guard(inner);
  }

  override settle(): void {
    const { fronds, findings } = this.assembly;
    const stored = this.storedHere();

    findings.push(
      ...stored.flatMap((entity) => Relations.unwritableNulls(entity)),
      ...this.relations.uncheckedReferences(
        stored.flatMap(({ name, entityClass }) =>
          this.relations.checksOf(name, entityClass).filter(({ isKept }) => !isKept?.()),
        ),
      ),
      ...this.relations.referencesWithoutPeer(fronds.flatMap((frond) => frond.entities)),
    );
  }

  /** What the other processes ask of the rows held here. */
  override raise(app: App): void {
    const { container, membership } = this.assembly;

    container.registerValue('Releasing', this.relations);
    new RelationReadings(this.relations, (entity) => membership.storageFor(entity)).serve(
      app,
    );
  }

  /** The tables are what they will be, and no transaction holds the connection yet. */
  override async risen(): Promise<void> {
    await this.relations.ready();
    const { findings } = this.assembly;
    findings.push(...this.relations.brokenPromises());
    findings.settle();
  }

  private storedHere(): EntityEntry[] {
    const { fronds, modules, options } = this.assembly;
    if (!options.storageFactory) return [];

    return fronds
      .filter((frond) => !frond.isRemote())
      .flatMap((frond) => frond.entities)
      .filter(({ name }) => !modules.holds(name));
  }

  /** Where the entity's source can lock the targets it names: the write runs under the lock, on rows bound to it. */
  private holdingOf(entity: string): Holding | undefined {
    const { rowHosts } = this;
    const source = rowHosts.sourceOf(entity);
    const lock = source === undefined ? undefined : rowHosts.lockIn(source);
    if (!lock) return undefined;

    return (targets, write) =>
      lock.whileReferencing(targets, async (factory, leaving) => {
        if (leaving.length > 0) {
          throw new ValidationFailedError(
            `${entity} names rows being deleted: ${leaving.join(', ')}`,
            { details: { leaving } },
          );
        }

        return binding.within(
          {
            rowsOf: (name, schema) =>
              rowHosts.sourceOf(name) === source ? factory(schema, name) : undefined,
          },
          write,
        );
      });
  }
}
