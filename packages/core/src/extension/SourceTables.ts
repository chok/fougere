import { lowerFirst, Role, type SchemaView } from '@fougere/schema';
import { SharedTables, type Declaring } from '../descriptor/SharedTables.js';
import type { SourceView } from './SourceView.js';
import type { TargetLocks } from './TargetLock.js';

/** The tables of these fronds, as the source holding them is handed them. */
export class SourceTables {
  private readonly all: ReadonlyMap<string, SchemaView>;

  constructor(fronds: readonly Declaring[]) {
    this.all = new SharedTables(fronds).all;
  }

  /**
   * Every table, or those `holds` keeps and the rest named.
   * One naming rows of another source holds the table its locks are written in too.
   */
  view(holds?: (name: string) => boolean, locks?: TargetLocks): SourceView {
    const { all } = this;
    if (!holds) return { entities: all };

    const entities = new Map([...all].filter(([name]) => holds(name)));
    if (locks && this.isNamingRowsElsewhere([...entities.values()], holds))
      entities.set(locks.table.name, locks.table.entityClass);

    return {
      entities,
      inOtherSources: [...all.keys()].filter((name) => !holds(name)).sort(),
    };
  }

  private isNamingRowsElsewhere(
    schemas: readonly SchemaView[],
    holds: (name: string) => boolean,
  ): boolean {
    return schemas
      .flatMap((schema) =>
        Object.values(schema.getFields()).map((field) => new Role(field).relation),
      )
      .some(
        (relation) =>
          relation?.kind === 'one' && !holds(lowerFirst(relation.to()?.name ?? '')),
      );
  }
}
