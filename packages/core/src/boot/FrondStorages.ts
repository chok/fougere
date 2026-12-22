import type { Container } from '@fougere/container';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import { nameOf } from '../descriptor/FrondDescriptor.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { ProviderEntry } from '../descriptor/ProviderEntry.js';
import type { GuardReport } from '../dispatch/GuardReport.js';
import { StorageGuard } from '../dispatch/StorageGuard.js';
import { declares } from '../extension/Source.js';
import { outsideFrames, registerFrames } from '../module/frame/together.js';
import { RelationGuard, type Holding } from '../module/relation/RelationGuard.js';
import { refuseUnwritableNull, relationChecksOf, releasing } from '../module/relation/relations.js';
import { entitiesKeptBy, repositoryKeyOf } from '../prefab/Repository.js';
import { storageKeyOf, type Storage } from '../storage/Storage.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';
import type { AggregateOwners } from './AggregateOwners.js';
import { EntityQuery } from './EntityQuery.js';
import type { InstalledFrond } from './InstalledFrond.js';
import { wrapping } from './ports.js';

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
    const { frond, scope, log, assembly: { entityByName, options: { sourcesFactory } } } = this.installed;
    if (!frond.reads?.length) return;

    if (!sourcesFactory) {
      log.warn(
        `[reads] ${frond.reads.join(', ')}: in frond.config.ts, but nothing here can read across sources, `
        + 'so a handler asking for Reads fails at its first call. Install @fougere/adapter-duckdb, or remove reads:.',
      );

      return;
    }

    const named = frond.reads.map((name) => entityByName.get(lowerFirst(name))).filter((entity) => entity !== undefined);
    const missing = frond.reads.filter((name) => !entityByName.has(lowerFirst(name)));
    if (missing.length > 0) {
      log.warn(`[reads] ${missing.join(', ')}: in frond.config.ts, but no such entity exists in this app. Check the spelling.`);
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

    scope.registerValue(storageKeyOf(entity.name), rows);
    scope.registerValue(repositoryKeyOf(entity.name), rows);
  }

  /** The classes extending `Repository<Post>`, each under the key it answers. */
  registerRepositories(): void {
    const { frond, assembly: { plugged } } = this.installed;
    const repositories = Map.groupBy(
      frond.providers.filter((provider) => entitiesKeptBy(provider).length === 1),
      (provider) => repositoryKeyOf(entitiesKeptBy(provider)[0]!),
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

  /** One frame per `Together<[…]>` a class of the frond asks for. */
  registerFrames(): void {
    const { frond, scope, log, assembly } = this.installed;
    const { fronds, entityByName, frondOf, installed, options, refused } = assembly;
    const asked = frond.classes.flatMap(({ deps, filePath }) => deps.map((key) => ({ key, filePath })));

    registerFrames(scope, asked, {
      opener: frond,
      fronds,
      entityByName,
      frondOf,
      hostedHere: (name) => !fronds.isRemote(name),
      storageFactory: options.storageFactory,
      sourceOf: options.sourceOf,
      transacts: options.transacts,
      transacted: options.transacted,
      rowsOf: (member, realization) => installed.get(member.frond)!.storages.rowsOf(member, realization, { inUnitOfWork: true }),
      log,
    }, refused);
  }

  /** What an engine hands out, behind the frond's links and the guards every write goes through. */
  rowsOf(entity: Rows, realization: Storage, { scope = this.installed.scope, report, inUnitOfWork = false }: RowsOptions = {}): Storage {
    const links = this.installed.hostPorts.get('Storage') ?? [];
    const linked = wrapping('Storage', links, realization, (dependency) => scope.resolve(dependency));
    const related = this.relationGuardOf(entity, inUnitOfWork).guard(linked);
    const judged = new StorageGuard(entity.schema.getFields(), entity.name, report).guard(related);
    const guarded = inUnitOfWork ? judged : outsideFrames(judged, entity.name);

    return new EntityQuery(this.installed, entity.name).over(guarded, realization);
  }

  private registerEntity(entity: EntityEntry): void {
    const { frond, scope, log, assembly: { refused, relations, rowHosts } } = this.installed;
    const { name, entityClass, filePath } = entity;
    const handler = frond.handlers.find((one) => one.address === name && !one.surface);
    const realization = this.realizationOf(entity, handler && this.viewOf(entity, handler));

    refused.push(...refuseUnwritableNull(entityClass, name, filePath));
    relations.push(...relationChecksOf(entityClass, name, rowHosts));

    const rows = this.rowsOf(this.rowsIn(entity), realization);
    scope.registerValue(storageKeyOf(name), rows);

    const owner = this.owners.of(name);
    if (owner) log.debug(`${name} — owned by ${owner}, no default repository`);
    else if (!scope.has(repositoryKeyOf(name))) scope.registerValue(repositoryKeyOf(name), rows);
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

    const { rowHosts } = this.installed.assembly;
    const checks = relationChecksOf(entity.schema, entity.name, rowHosts);
    const guard = new RelationGuard(entity.name, checks, releasing(rowHosts), inUnitOfWork ? undefined : this.holdingOf(entity));
    guards.set(entity.schema, guard);

    return guard;
  }

  /** Where the entity's source holds marks: the write runs in its unit of work, through the same chain rebuilt on it. */
  private holdingOf(entity: Rows): Holding | undefined {
    const { rowHosts, frondOf, installed } = this.installed.assembly;
    const source = rowHosts.sourceOf(entity.name);
    const kept = source === undefined ? undefined : rowHosts.marksIn(source);
    if (!kept) return undefined;

    return (marks, write) => kept.holding(marks, async (factory, gone) => {
      if (gone.length > 0) {
        throw new FougereError({
          code: ErrorCode.VALIDATION_FAILED,
          message: `${entity.name} names rows being deleted: ${gone.join(', ')}`,
          details: gone,
        });
      }
      const { storages } = installed.get(frondOf.get(entity.name)!)!;

      return write(storages.rowsOf(entity, factory(entity.schema, entity.name), { inUnitOfWork: true }) as never);
    });
  }

  /** Whether a source holds the entity; refused when `sources:` leaves it out of every list. */
  private isPlaced(entity: EntityEntry): boolean {
    const { frond, assembly: { options, refused } } = this.installed;
    if (!options.sourceOf || options.sourceOf(entity.name) !== undefined) return true;

    refused.push({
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
    const { log, assembly: { options } } = this.installed;
    const unenforced = entities
      .map(({ name, entityClass }) => ({ name, entityClass, source: options.sourceOf?.(name) ?? 'default' }))
      .filter(({ entityClass, source }) => declares(entityClass, 'unique') && options.enforces?.(source, 'unique') === false)
      .map(({ name, source }) => `${name} in '${source}'`);
    if (unenforced.length === 0) return;

    log.warn(`${unenforced.join(', ')}: unique, but this source does not enforce it, so two writes at the same moment can both pass.`);
  }

  private refuseSecondRepository(key: string, repositories: readonly ProviderEntry[]): void {
    this.installed.assembly.refused.push({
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
