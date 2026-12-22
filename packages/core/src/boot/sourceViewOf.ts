import { lowerFirst, Role, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from '../descriptor/EntityEntry.js';
import { tablesOf } from '../descriptor/tables.js';
import type { SourceView } from '../extension/SourceView.js';
import FougereTarget, { FOUGERE_TARGET } from '../module/mark/FougereTarget.js';

/**
 * What a source holds of these fronds — every entity, or the ones `holds` keeps and the rest named.
 * One naming rows of another source holds their marks too.
 */
export function sourceViewOf(
  fronds: readonly { readonly name?: string; readonly entities: readonly Pick<EntityEntry, 'name' | 'entityClass'>[] }[],
  holds?: (name: string) => boolean,
): SourceView {
  const all = tablesOf(fronds).tables;
  if (!holds) return { entities: all };

  const entities = new Map([...all].filter(([name]) => holds(name)));
  const references = [...entities.values()].flatMap((schema) => Object.values(schema.getFields())).map((field) => Role.of(field));
  const isNamingElsewhere = references.some((role) => role.isReference() && !holds(lowerFirst(role.target?.name ?? '')));
  if (isNamingElsewhere) entities.set(FOUGERE_TARGET, FougereTarget as SchemaView);

  return { entities, inOtherSources: [...all.keys()].filter((name) => !holds(name)).sort() };
}
