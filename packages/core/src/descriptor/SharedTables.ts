import { entity, optional, type Field, type SchemaView } from '@fougere/schema';
import type { EntityEntry } from './EntityEntry.js';

/** Two fronds declaring one field of a table differently — one column has one shape. */
export interface Contradiction {
  entity: string;
  field: string;
  fronds: readonly [string, string];
  /** Where the second declaration is — what a refusal names. */
  filePath: string;
}

interface Declaring {
  readonly name?: string;
  readonly entities: readonly (Pick<EntityEntry, 'name' | 'entityClass'> & { filePath?: string })[];
}

/** What one frond says of a table. */
interface View {
  frond: string;
  schema: SchemaView;
  filePath: string;
}

/** Each entity name's table: the union of what every frond declaring it says, a field one of them leaves out being optional. */
export class SharedTables {
  readonly all = new Map<string, SchemaView>();

  readonly contradictions: Contradiction[] = [];

  constructor(fronds: readonly Declaring[]) {
    for (const [name, views] of SharedTables.viewsOf(fronds)) {
      this.all.set(name, views.length === 1 ? views[0]!.schema : this.union(name, views));
    }
  }

  private union(name: string, views: readonly View[]): SchemaView {
    const columns = new Map<string, { frond: string; field: Field }>();
    for (const { frond, schema, filePath } of views) {
      for (const [key, field] of Object.entries(schema.getFields()) as [string, Field][]) {
        const known = columns.get(key);
        if (!known) columns.set(key, { frond, field });
        else if (!SharedTables.isSame(known.field, field)) this.contradictions.push({ entity: name, field: key, fronds: [known.frond, frond], filePath });
      }
    }
    const isEverywhere = (key: string) => views.every(({ schema }) => key in schema.getFields());
    const table = entity(Object.fromEntries([...columns].map(([key, { field }]) => [key, isEverywhere(key) ? field : optional(field)])) as never);
    Object.defineProperty(table, 'name', { value: (views[0]!.schema as { name?: string }).name ?? name });

    return table as unknown as SchemaView;
  }

  private static viewsOf(fronds: readonly Declaring[]): Map<string, View[]> {
    const views = new Map<string, View[]>();
    for (const { name: frond = 'a frond', entities } of fronds) {
      for (const { name, entityClass: schema, filePath = '' } of entities) {
        const known = views.get(name) ?? [];
        if (!known.some((view) => view.schema === schema)) known.push({ frond, schema, filePath });
        views.set(name, known);
      }
    }

    return views;
  }

  /** What a field points at is a function, compared by the entity it names. */
  private static isSame(one: Field, other: Field): boolean {
    const written = (field: Field) => JSON.stringify(field, (_key, value: unknown) =>
      (typeof value === 'function' ? (value as () => { name?: string })().name ?? 'anonymous' : value));

    return written(one) === written(other);
  }
}
