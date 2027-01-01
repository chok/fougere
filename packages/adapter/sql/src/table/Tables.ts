import type { SourceView } from '@fougere/core';
import { lowerFirst, type SchemaView } from '@fougere/schema';
import { SqlName } from '../SqlName.js';
import { Table } from './Table.js';
import { ReferenceTargets } from './ReferenceTargets.js';

/** Every table a source asks for, each `ref()` pointing at the one of its entity. */
export class Tables {
  readonly all: readonly Table[];

  private readonly byName: ReadonlyMap<string, Table>;

  private constructor(all: readonly Table[]) {
    this.all = all;
    this.byName = new Map(all.map((table) => [table.name, table]));
  }

  static fromView(
    { entities, inOtherSources }: SourceView,
    tableName: (entity: string) => string = SqlName.table,
  ): Tables {
    const entitiesByName = new Map<string, readonly [string, SchemaView]>();
    for (const [name, entity] of entities) {
      const isTable = !entity.derivation || entity.anchored;
      if (isTable && !entitiesByName.has(lowerFirst(name)))
        entitiesByName.set(lowerFirst(name), [tableName(name), entity]);
    }
    const tables = [...entitiesByName.values()];
    const targets = new ReferenceTargets(
      tableName,
      new Map(tables.map(([name, entity]) => [entity, name])),
      [...entitiesByName.keys()],
      inOtherSources,
    );

    return new Tables(tables.map(([name, entity]) => new Table(name, entity, targets)));
  }

  find(name: string): Table | undefined {
    return this.byName.get(name);
  }
}
