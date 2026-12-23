import type { SourceView } from '@fougere/core';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import type { Dialect } from '../dialect/Dialect.js';
import { LiveSchema } from '../live/LiveSchema.js';
import { Additions } from '../migration/Additions.js';
import { SqlName } from '../SqlName.js';
import { Table } from './Table.js';
import { Targets } from './Targets.js';

/** Every table a source asks for, each `ref()` pointing at the one of its entity. */
export class Tables {
  readonly all: readonly Table[];

  private readonly byName: ReadonlyMap<string, Table>;

  private constructor(all: readonly Table[]) {
    this.all = all;
    this.byName = new Map(all.map((table) => [table.name, table]));
  }

  static of({ entities, inOtherSources }: SourceView, tableName: (entity: string) => string = SqlName.table): Tables {
    const held = new Map<string, readonly [string, SchemaView]>();
    for (const [name, entity] of entities) {
      const isTable = !entity.derivation || entity.anchored;
      if (isTable && !held.has(lowerFirst(name))) held.set(lowerFirst(name), [tableName(name), entity]);
    }
    const tables = [...held.values()];
    const targets = new Targets(tableName, new Map(tables.map(([name, entity]) => [entity, name])), [...held.keys()], inOtherSources);

    return new Tables(tables.map(([name, entity]) => new Table(name, entity, targets)));
  }

  named(name: string): Table | undefined {
    return this.byName.get(name);
  }

  /** The statements making all of it on an empty database. */
  createSQL(dialect: Dialect): string[] {
    return new Additions(this.all, new LiveSchema(), dialect).statements();
  }
}
