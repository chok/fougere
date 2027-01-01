import { BootError, type SourceView } from '@fougere/core';
import {
  FieldSet,
  Lifecycle,
  lowerFirst,
  Role,
  UUID_GENERATORS,
  type Field,
  type SchemaView,
} from '@fougere/schema';
import { SqlName } from '../SqlName.js';
import { Column } from './Column.js';
import type { ColumnReference } from './ColumnReference.js';

type Target = Partial<SchemaView> & { name?: string };

/** What a `ref()` points at among the tables created with its own: a table and a column, or another source. */
export class ReferenceTargets {
  private readonly entitiesHere: ReadonlySet<string>;

  /** The entities another source holds; `undefined` when nothing says where the others are. */
  private readonly entitiesInOtherSources: ReadonlySet<string> | undefined;

  constructor(
    private readonly tableName: (entity: string) => string = SqlName.table,
    /** The entities whose tables are created with it, and what each is called. */
    private readonly tables: ReadonlyMap<SchemaView, string> = new Map(),
    names: readonly string[] = [],
    inOtherSources?: SourceView['inOtherSources'],
  ) {
    this.entitiesHere = new Set(names.map(lowerFirst));
    this.entitiesInOtherSources =
      inOtherSources && new Set(inOtherSources.map(lowerFirst));
  }

  /** The foreign key of a field, `undefined` when it has none here. */
  referenceOf(field: Field): ColumnReference | undefined {
    const role = new Role(field);
    if (role.relation?.kind !== 'one') return undefined;
    const target = role.relation?.to();
    const table = this.tables.get(target) ?? this.resolveTableName(target);
    if (table === undefined) return undefined;

    const [name, key] = this.keyOf(target) ?? ['id'];

    return {
      table,
      column: SqlName.column(name),
      ...(key &&
        key !== field && {
          key: new Column(name, key, this, target.getAdapters?.().sql?.[name]),
        }),
      ...(role.relation?.onDelete && { onDelete: role.relation?.onDelete }),
    };
  }

  /** Whether the values are UUIDs: generated as such, or those of a key that is. */
  holdsUuids(field: Field): boolean {
    const generator = new Lifecycle(field).create?.generate;
    if (generator !== undefined) return UUID_GENERATORS.has(generator);
    if (new Role(field).relation?.kind !== 'one') return false;
    const { name } = new Role(field).relation?.to() ?? {};
    const target = [...this.tables.keys()].find((schema) => schema.name === name);
    const key = target && this.keyOf(target)?.[1];

    return key !== undefined && this.holdsUuids(key);
  }

  private resolveTableName({ name = '' }: Target): string | undefined {
    const entity = lowerFirst(name);
    if (this.entitiesInOtherSources?.has(entity)) return undefined;
    if (this.entitiesInOtherSources && !this.entitiesHere.has(entity)) {
      throw new BootError({
        code: 'reference-without-source',
        subject: `ref(${name || '?'})`,
        message:
          `No source holds ${name || 'this entity'}. ` +
          'Check that the entity exists and that `sources:` spells its name the same way.',
      });
    }

    return this.tableName(entity);
  }

  private keyOf(target: Target): [string, Field] | undefined {
    const fields = target.getFields?.() ?? {};
    const name = new FieldSet(fields).primary;

    return name === undefined ? undefined : [name, fields[name]!];
  }
}
