import { ValidationFailedError } from '@fougere/error';
import { Key } from '../wire/Key.js';
import type { Container } from '@fougere/container';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { GuardReport } from '../dispatch/GuardReport.js';
import { StorageGuard } from '../dispatch/StorageGuard.js';
import { declares } from '../extension/Source.js';
import { FrameGuard } from '../module/frame/FrameGuard.js';
import { Frames } from '../module/frame/Frames.js';
import type { FrameWorld } from '../module/frame/FrameWorld.js';
import { RelationGuard, type Holding } from '../module/relation/RelationGuard.js';
import { Relations } from '../module/relation/Relations.js';
import { entitiesKeptBy } from '../prefab/Repository.js';
import type { Storage } from '../storage/Storage.js';
import type { AggregateOwners } from './AggregateOwners.js';
import { EntityQuery } from './EntityQuery.js';
import type { InstalledFrond } from './InstalledFrond.js';

type Rows = Pick<EntityEntry, 'name'> & { schema: SchemaView };

interface RowsOptions {
  /** Where the links in front of `Storage` find their dependencies — the frond's scope when nothing says so. */
  scope?: Container;
  report?: GuardReport;
  inUnitOfWork?: boolean;
}

/** The rows of a frond's entities, as its classes reach them: linked, then guarded. */
export class FrondStorages {
  private readonly relationGuards = new Map<SchemaView, RelationGuard>();

  private readonly relationGuardsInUnitOfWork = new Map<SchemaView, RelationGuard>();

  constructor(private readonly installed: InstalledFrond, private readonly owners: AggregateOwners) {}

  /** The reader across sources, for a frond that lists `reads:`. */
  async registerReads(): Promise<void> {
    const { frond, scope, log, assembly: { entityByName, findings, options: { sourcesFactory } } } = this.installed;
    if (!frond.reads?.length) return;

    if (!sourcesFactory) {
      findings.push({
        severity: 'warning',
        code: 'reads-without-reader',
        frond: frond.name,
        subject: `reads: ${frond.reads.join(', ')}`,
        message: 'Nothing here can read across sources, so a handler asking for Reads fails at its first call. '
          + 'Install @fougere/adapter-duckdb, or remove reads: from frond.config.ts.',
      });

      return;
    }

    const named = frond.reads.map((name) => entityByName.get(lowerFirst(name))).filter((entity) => entity !== undefined);
    const missing = frond.reads.filter((name) => !entityByName.has(lowerFirst(name)));
    if (missing.length > 0) {
      findings.push({
        severity: 'warning',
        code: 'reads-unknown',
        frond: frond.name,
        subject: `reads: ${missing.join(', ')}`,
        message: 'It is in frond.config.ts, but no such entity exists in this app. Check the spelling.',
      });
    }

    scope.registerValue('Reads', await sourcesFactory(named, frond.name));
    log.debug(`cross-source reader over ${named.length} entit(ies)`);
  }

  /** The storage and the default repository of each entity. */
  register(): void {
    const { frond, log, assembly: { options } } = this.installed;
    if (!options.storageFactory) return;

    const stored = frond.entities.filter((entity) => !this.installed.isValue(entity.name));
    const placed = stored.filter((entity) => this.isPlaced(entity));
    for (const entity of placed) this.registerEntity(entity);

    if (frond.entities.length > 0) {
      log.debug(`${frond.entities.length} entity storage(s): ${frond.entities.map((entity) => entity.name).join(', ')}`);
    }
    this.warnUnenforced(placed);
  }

  /** The storage of an entity on a surface, narrowed to what its handler shows there. */
  registerSurface(entity: EntityEntry, handler: HandlerEntry, scope: Container): void {
    if (!this.installed.assembly.options.storageFactory) return;

    const view = this.viewOf(entity, handler);
    const report: GuardReport = {
      ...(view ? { view: view.getFields() } : {}),
      outOfView: (message) => this.installed.log.warn(message),
    };
    const rows = this.rowsOf(this.rowsIn(entity), this.realizationOf(entity, view), { scope, report });

    scope.registerValue(Key.storage(entity.name), rows);
    scope.registerValue(Key.repository(entity.name), rows);
  }

  /** The classes extending `Repository<Post>`, each under the key it answers. */
  registerRepositories(): void {
    const { frond, assembly: { plugged } } = this.installed;
    const repositories = Map.groupBy(
      frond.providers.filter((provider) => entitiesKeptBy(provider).length === 1),
      (provider) => Key.repository(entitiesKeptBy(provider)[0]!),
    );

    for (const [key, [repository, ...others]] of repositories) {
      if (others.length > 0) {
        this.refuseSecondRepository(key, [repository!, ...others]);
        continue;
      }
      this.installed.registerClass(key, repository!, nameOf(repository!));
      plugged.push({ point: key, by: 'type', frond: frond.name, answers: [nameOf(repository!)] });
    }
  }

  /** One frame per `Transaction<[…]>` a class of the frond asks for. */
  registerFrames(): void {
    const { frond, scope, log, assembly } = this.installed;
    const { fronds, entityByName, frondOf, installed, options, findings } = assembly;
    const asked = frond.classes.flatMap(({ deps, filePath }) => deps.map((key) => ({ key, filePath })));

    const world: FrameWorld = {
      opener: frond,
      fronds,
      entityByName,
      frondOf,
      storageFactory: options.storageFactory,
      sources: options,
      rowsOf: (member, realization) => installed.get(member.frond)!.storages.rowsOf(member, realization, { inUnitOfWork: true }),
      log,
    };

    new Frames(world, scope, findings).register(asked);
  }

  /** What an engine hands out, behind the frond's links and the guards every write goes through. */
  rowsOf(entity: Rows, realization: Storage, { scope = this.installed.scope, report, inUnitOfWork = false }: RowsOptions = {}): Storage {
    const query = new EntityQuery(this.installed, entity.name);
    const linked = this.installed.ports.inFrontOf('Storage', query.over(realization), (dependency) => scope.resolve(dependency));
    const related = this.relationGuardOf(entity, inUnitOfWork).guard(linked);
    const judged = new StorageGuard(entity.schema.getFields(), entity.name, report).guard(related);
    const guarded = inUnitOfWork ? judged : new FrameGuard(entity.name).guard(judged);

    return query.through(guarded);
  }

  private registerEntity(entity: EntityEntry): void {
    const { frond, scope, log, assembly: { findings, relationChecks, relations } } = this.installed;
    const { name, entityClass } = entity;
    const handler = frond.handlers.find((one) => one.address === name && !one.surface);
    const realization = this.realizationOf(entity, handler && this.viewOf(entity, handler));

    findings.push(...Relations.unwritableNulls(entity));
    relationChecks.push(...relations.checksOf(name, entityClass));

    const rows = this.rowsOf(this.rowsIn(entity), realization);
    scope.registerValue(Key.storage(name), rows);

    const owner = this.owners.of(name);
    if (owner) log.debug(`${name} — owned by ${owner}, no default repository`);
    else if (!scope.has(Key.repository(name))) scope.registerValue(Key.repository(name), rows);
  }

  private rowsIn({ name, entityClass }: EntityEntry): Rows {
    return { name, schema: entityClass };
  }

  private realizationOf({ name, entityClass }: EntityEntry, view: SchemaView | undefined): Storage {
    const storage = this.installed.assembly.options.storageFactory!(entityClass, name);

    return view ? storage.output(view) : storage;
  }

  /** The view a handler reads an entity through, `undefined` when it reads it whole. */
  private viewOf(entity: EntityEntry, handler: HandlerEntry): SchemaView | undefined {
    const view = handler.outputOverride ?? this.installed.frond.entityKeptBy(handler);

    return view === entity.entityClass ? undefined : view;
  }

  private relationGuardOf(entity: Rows, inUnitOfWork: boolean): RelationGuard {
    const guards = inUnitOfWork ? this.relationGuardsInUnitOfWork : this.relationGuards;
    const known = guards.get(entity.schema);
    if (known) return known;

    const { relations } = this.installed.assembly;
    const checks = relations.checksOf(entity.name, entity.schema);
    const guard = new RelationGuard(entity.name, checks, relations, inUnitOfWork ? undefined : this.holdingOf(entity));
    guards.set(entity.schema, guard);

    return guard;
  }

  /** Where the entity's source can lock the targets it names: the write runs under the lock, through the same chain rebuilt on its rows. */
  private holdingOf(entity: Rows): Holding | undefined {
    const { rowHosts, frondOf, installed } = this.installed.assembly;
    const source = rowHosts.sourceOf(entity.name);
    const lock = source === undefined ? undefined : rowHosts.lockIn(source);
    if (!lock) return undefined;

    return (targets, write) => lock.whileNamed(targets, async (factory, leaving) => {
      if (leaving.length > 0) {
        throw new ValidationFailedError(`${entity.name} names rows being deleted: ${leaving.join(', ')}`, { details: leaving });
      }
      const { storages } = installed.get(frondOf.get(entity.name)!)!;

      return write(storages.rowsOf(entity, factory(entity.schema, entity.name), { inUnitOfWork: true }) as never);
    });
  }

  /** Whether a source holds the entity; refused when `sources:` leaves it out of every list. */
  private isPlaced(entity: EntityEntry): boolean {
    const { frond, assembly: { options, findings } } = this.installed;
    if (!options.sourceOf || options.sourceOf(entity.name) !== undefined) return true;

    findings.push({
      severity: 'blocking',
      code: 'source-missing',
      frond: frond.name,
      subject: entity.name,
      filePath: entity.filePath,
      message: `${entity.name} lives in no source: every entry of sources: lists its rows, so none holds the rest. `
        + `Add '${entity.name}' to the rows: of one, or give one source no rows: list.`,
    });

    return false;
  }

  private warnUnenforced(entities: readonly EntityEntry[]): void {
    const { frond, assembly: { findings, options } } = this.installed;
    const unenforced = entities
      .map(({ name, entityClass }) => ({ name, entityClass, source: options.sourceOf?.(name) ?? 'default' }))
      .filter(({ entityClass, source }) => declares(entityClass, 'unique') && options.enforces?.(source, 'unique') === false)
      .map(({ name, source }) => `${name} in '${source}'`);
    if (unenforced.length === 0) return;

    findings.push({
      severity: 'warning',
      code: 'unique-not-enforced',
      frond: frond.name,
      subject: unenforced.join(', '),
      message: 'It is unique, but this source does not enforce it, so two writes at the same moment can both pass.',
    });
  }

  private refuseSecondRepository(key: string, repositories: readonly ProviderEntry[]): void {
    this.installed.assembly.findings.push({
      severity: 'blocking',
      code: 'repository-twice',
      frond: this.installed.frond.name,
      subject: key,
      filePath: repositories[1]!.filePath,
      message: `${repositories.map(nameOf).join(' and ')} both extend the repository ${key} answers, and one key has one `
        + 'answer. Keep one; the other may ask for it.',
    });
  }
}
