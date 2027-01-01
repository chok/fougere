import {
  ConfigEntry,
  FOUGERE_VALUE,
  FougereValue,
  SourceTables,
  type App,
  type Constraint,
  type Source,
  type SourceView,
  type StorageFactory,
  type ValueSources,
} from '@fougere/core';
import type { ResolvedStorage } from './ResolvedStorage.js';
import type { SourceEntities } from './SourceEntities.js';
import { SourceHomes } from './SourceHomes.js';
import { SourceValues } from './SourceValues.js';

type Viewed = Pick<App, 'fronds' | 'targetLocks'>;

/** The data layer of an app: each entity in the source that holds it, and every source asked what one is. */
export class RoutedStorage {
  private readonly homes: SourceHomes;

  constructor(placed: Record<string, SourceEntities>) {
    this.homes = new SourceHomes(placed);
  }

  /** As a host hands it over, each member taken off it alone. */
  get resolved(): ResolvedStorage {
    const { homes } = this;

    return {
      storageFactory: (entity, name) => this.holding(name).storageFactory(entity, name),
      sourceOf: (entity) => homes.ofRows(entity),
      factoryIn: (source) => this.find(source)?.storageFactory,
      databaseOf: (source) =>
        (this.find(source) as { database?: unknown } | undefined)?.database,
      sources: () => homes.names,
      transacts: (source) => this.find(source)?.transacted !== undefined,
      enforces: (source, constraint: Constraint) =>
        this.find(source)?.enforces?.includes(constraint) ?? false,
      references: async (source, view) => this.find(source)?.references?.(view),
      transacted: (source, work) => this.transacted(source, work),
      migrate: (app) => this.migrate(app),
      pending: (app) => this.pending(app),
      ...this.values,
      close: () => this.close(),
    };
  }

  private get values(): { values?: ValueSources } {
    return this.homes.hasValues() ? { values: new SourceValues(this.homes).reading } : {};
  }

  private async transacted<Answered>(
    name: string,
    work: (factory: StorageFactory) => Promise<Answered>,
  ): Promise<Answered> {
    const source = this.find(name);
    if (!source)
      throw new Error(
        `No source named '${name}'. Sources: ${this.homes.names.join(', ')}.`,
      );
    if (!source.transacted) throw new Error(`Source '${name}' has no transactions.`);

    return source.transacted(work);
  }

  private async migrate(app: Viewed): Promise<string | undefined> {
    const reports: string[] = [];
    for (const name of this.homes.names) {
      const report = await this.find(name)!.migrate?.(this.viewOf(app, name));
      if (report) reports.push(report);
    }

    return reports.length > 0 ? reports.join('\n') : undefined;
  }

  /** What each source lacks, by its name but for the fallback. */
  private async pending(app: Viewed): Promise<string[]> {
    const lines: string[] = [];
    for (const name of this.homes.names) {
      const missing = (await this.find(name)!.pending?.(this.viewOf(app, name))) ?? [];
      lines.push(
        ...missing.map((line) =>
          name === this.homes.fallback ? line : `${name}: ${line}`,
        ),
      );
    }

    return lines;
  }

  /** Closes every source, the last opened first; one that refuses does not keep the others open. */
  private async close(): Promise<void> {
    const refusals: unknown[] = [];
    for (const name of this.homes.names.reverse()) {
      try {
        await this.find(name)!.close?.();
      } catch (refusal) {
        refusals.push(refusal);
      }
    }
    if (refusals.length === 1) throw refusals[0];
    if (refusals.length > 1)
      throw new AggregateError(refusals, `${refusals.length} sources did not close.`);
  }

  private holding(entity: string): Source {
    const source = this.homes.ofRows(entity);
    if (source !== undefined) return this.find(source)!;

    return new ConfigEntry('sources').refuse(
      'source-missing',
      `No source holds '${entity}'. Add it to the rows: of one.`,
    );
  }

  private find(name: string): Source | undefined {
    return this.homes.sources[name]?.source;
  }

  /** The tables of a source, the one its values are kept in included. */
  private viewOf(app: Viewed, name: string): SourceView {
    const { homes } = this;
    const view = new SourceTables(app.fronds).view(
      (entity) => homes.ofRows(entity) === name && homes.ofValue(entity) === undefined,
      app.targetLocks,
    );
    if (this.find(name)!.value || !homes.holdsValues(name)) return view;

    return {
      ...view,
      entities: new Map([...view.entities, [FOUGERE_VALUE, FougereValue]]),
    };
  }
}
