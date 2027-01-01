import { lowerFirst, Role, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import { SharedTables } from '../descriptor/SharedTables.js';
import type { SourceView } from '../extension/SourceView.js';
import type { TargetLocks } from '../extension/TargetLock.js';

/**
 * What a source holds of these fronds — every entity, or the ones `holds` keeps and the rest named.
 * One naming rows of another source holds the table its locks are written in too.
 */
export function sourceViewOf(
  fronds: readonly { readonly name?: string; readonly entities: readonly Pick<EntityEntry, 'name' | 'entityClass'>[] }[],
  holds?: (name: string) => boolean,
  locks?: TargetLocks,
): SourceView {
  const all = new SharedTables(fronds).all;
  if (!holds) return { entities: all };

  const entities = new Map([...all].filter(([name]) => holds(name)));
  const references = [...entities.values()].flatMap((schema) => Object.values(schema.getFields())).map((field) => new Role(field));
  const referencesOtherSource = references.some((role) => role.relation?.kind === 'one' && !holds(lowerFirst(role.relation?.to()?.name ?? '')));
  if (locks && referencesOtherSource) entities.set(locks.table.name, locks.table.entityClass as SchemaView);

  return { entities, inOtherSources: [...all.keys()].filter((name) => !holds(name)).sort() };
}
