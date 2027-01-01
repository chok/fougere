import { Project } from '@fougere/core/node';
import { Conventions, SourceTables } from '@fougere/core';
import type { Database, Migration, StepChange } from '@fougere/adapter-sql';
import type { SetDiff } from '@fougere/schema';
import { EntityShapes } from '../../../src/frozen/EntityShapes.js';
import { FrozenFrond } from '../../../src/frozen/FrozenFrond.js';
import { SourceMigration, type Loss } from '../../../src/migration/SourceMigration.js';
import ProjectScan from '../services/ProjectScan.js';
import type Migrate from '../entities/Migrate.js';

export interface MigrationPlan {
  /** Versions whose step was read, oldest first. */
  chain: string[];
  /** What touches live data — renames and drops, from the frozen chain and from `previous:`. */
  changes: StepChange[];
  /** Among them, the columns that go with what rows hold in them. */
  losses: Loss[];
  /** What the additive pass creates — a table, a column. */
  added: string[];
  refusals: Migration['refusals'][number][];
  /** What the plan cannot decide and a reader should — an undeclared rename, a drift. */
  warnings: string[];
  /** The statements actually run — empty unless `apply` was asked for. */
  ran: string[];
  /** The tables read on each SQL source. */
  checked: { source: string; tables: string[] }[];
}

/** Bringing the database up to what `fougere freeze` recorded — the one place a schema is written. */
export default class MigrateHandler {
  constructor(private projectScan: ProjectScan) {}

  /** Bring the database up to the entities. */
  async execute(input: Omit<Migrate, 'json'>): Promise<MigrationPlan> {
    const scan = await this.projectScan.at(input.root ?? undefined);
    const fronds = FrozenFrond.among(
      scan.fronds,
      new Conventions(scan.config.conventions).dirs.versions,
    );
    const versions = await Promise.all(fronds.map((frond) => frond.versions.list()));
    const nothing: MigrationPlan = {
      chain: this.chainOf(versions.flat()),
      changes: [],
      losses: [],
      added: [],
      warnings: [],
      ran: [],
      checked: [],
      refusals: [],
    };

    const refusals = input.latest
      ? []
      : (await Promise.all(fronds.map((frond) => frond.refusals()))).flat();
    if (refusals.length > 0) return { ...nothing, refusals };

    const { bootApp, resolveStorage } = await import('@fougere/defaults');
    const storage = resolveStorage(
      (await new Project(scan.root).config()).sources,
      scan.root,
    );
    try {
      const databases = (storage.sources?.() ?? []).flatMap((source) => {
        const database = storage.databaseOf?.(source) as Database | undefined;

        return database ? [{ source, database }] : [];
      });
      if (databases.length === 0) return nothing;

      const app = await bootApp(scan.root, {
        extensions: [{ name: 'schema' }, { name: 'seeds' }, { name: 'calls' }],
      });
      try {
        const step = await this.stepOf(
          versions.map((own) => own.flatMap((version) => version.step ?? [])),
          app.fronds.flatMap((frond) => frond.entities),
        );
        const view = new SourceTables(app.fronds).view();
        const sourceOf = storage.sourceOf ?? (() => databases[0]!.source);
        const migrations = await Promise.all(
          databases.map(({ source, database }) =>
            SourceMigration.read(
              source,
              database,
              this.onSource(step, source, sourceOf),
              view,
            ),
          ),
        );

        const changes = migrations.flatMap(({ plan }) => plan.changes);
        const renamed = new Set(
          changes.flatMap((change) =>
            change.kind === 'renameColumn'
              ? [`${change.table}.${change.to} — no column`]
              : [],
          ),
        );
        const planned: MigrationPlan = {
          ...nothing,
          changes,
          losses: (
            await Promise.all(migrations.map((migration) => migration.losses()))
          ).flat(),
          added: ((await storage.pending?.(app)) ?? []).filter(
            (line) => !renamed.has(line),
          ),
          refusals: migrations.flatMap((migration) => migration.refusals()),
          warnings: migrations.flatMap((migration) => migration.warnings()),
          checked: migrations.map((migration) => migration.checked()),
        };
        if (!input.apply || planned.refusals.length > 0) return planned;

        const ran: string[] = [];
        for (const migration of migrations) ran.push(...(await migration.apply()));
        const drift = await storage.migrate?.(app);

        return {
          ...planned,
          warnings: [...planned.warnings, ...(drift ? [drift] : [])],
          ran: [...ran, ...planned.added],
        };
      } finally {
        await app.dispose();
      }
    } finally {
      await storage.close?.();
    }
  }

  /** The versions that hold a step, whichever fronds recorded them. */
  private chainOf(versions: readonly { name: string; step?: SetDiff }[]): string[] {
    const names = versions.filter(({ step }) => step).map(({ name }) => name);

    return [...new Set(names)].sort((one, other) =>
      one.localeCompare(other, 'en', { numeric: true }),
    );
  }

  /** The recorded steps of each frond read as one, then what `previous:` declares beyond them. */
  private async stepOf(
    recorded: readonly SetDiff[][],
    entities: ConstructorParameters<typeof EntityShapes>[0],
  ): Promise<SetDiff> {
    const { StepChain } = await import('@fougere/adapter-sql');
    const frozen = new StepChain(
      recorded.map((steps) => new StepChain(steps).collapse()),
    ).collapse();

    return new StepChain([
      frozen,
      new EntityShapes(entities).renamesBeyond(frozen),
    ]).collapse();
  }

  private onSource(
    step: SetDiff,
    source: string,
    sourceOf: (entity: string) => string | undefined,
  ): SetDiff {
    return {
      ...step,
      entities: Object.fromEntries(
        Object.entries(step.entities).filter(([entity]) => sourceOf(entity) === source),
      ),
    };
  }
}
