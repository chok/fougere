import { SqlName } from '@fougere/adapter-sql';
import { Sources } from '@fougere/core';
import { lowerFirst, type Entity } from '@fougere/schema';
import { AttachedSource, type SourceEntry } from './AttachedSource.js';

export interface ConnectOptions {
  /** The app's sources, exactly as `fougere.config.ts` states them. */
  sources: Record<string, SourceEntry>;
  /** What this scope may read — and therefore what gets attached at all. */
  reads: readonly Entity[];
  /** Same resolver the storage uses, when an app renames tables. */
  tableName?: (name: string) => string;
}

/** The table of each entity a query may name, in the source that holds it. */
export class EntityTables {
  private readonly sourcesByName = new Map<string, AttachedSource>();

  private readonly tables: ReadonlyMap<unknown, string>;

  constructor(private readonly options: ConnectOptions) {
    const { reads, tableName = SqlName.table } = options;
    this.tables = new Map(
      reads.map((entity) => {
        const name = lowerFirst(entity.name ?? '');

        return [entity, this.sourceOf(name).table(tableName(name))];
      }),
    );
  }

  /** The sources the entities are in, each once. */
  get sources(): AttachedSource[] {
    return [...this.sourcesByName.values()];
  }

  /** What a query writes for an entity. */
  tableOf(entity: unknown): string {
    const table = this.tables.get(entity);
    if (table !== undefined) return table;
    const { name } = (entity ?? {}) as { name?: string };

    throw new Error(
      name
        ? `${name} is used in a query but is not in \`reads\`. Add it to the \`reads\` of connectSources().`
        : 'Only an entity can go inside ${…} in a source query. Write values in the query text, or filter the result.',
    );
  }

  private sourceOf(entity: string): AttachedSource {
    const name = this.nameOfSource(entity);
    if (name === undefined)
      throw new Error(
        `${entity} is in no source: none lists it, and none takes the rest. Add it to one in sources:.`,
      );
    const source =
      this.sourcesByName.get(name) ??
      new AttachedSource(name, this.options.sources[name]!);
    this.sourcesByName.set(name, source);

    return source;
  }

  /** The source that lists the entity, else the one that lists no rows, less those that hold values alone. */
  private nameOfSource(entity: string): string | undefined {
    const entries = Object.entries(this.options.sources);
    const listing = entries.find(([, { rows }]) =>
      rows?.some((one) => lowerFirst(one) === entity),
    );
    if (listing) return listing[0];
    const unlisted = entries.filter(
      ([, { type, rows }]) => rows === undefined && !Sources.find(type)?.readOnly,
    );

    return (unlisted.find(([, { values }]) => values === undefined) ?? unlisted[0])?.[0];
  }
}
