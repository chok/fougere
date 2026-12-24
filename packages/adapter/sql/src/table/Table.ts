import { BootError } from '@fougere/core';
import { dotted, Role, type SchemaView } from '@fougere/schema';
import { sql, type ColumnDefinitionBuilder } from 'kysely';
import type { Dialect } from '../dialect/Dialect.js';
import { sqlEntries } from '../fields/SqlFields.js';
import { SqlName } from '../SqlName.js';
import { Column } from './Column.js';
import type { Index } from './Index.js';
import { ReferenceTargets } from './ReferenceTargets.js';

/** One entity as a table, and the SQL each engine makes it with. */
export class Table {
  readonly columns: readonly Column[];

  /** The columns of a key made of several, empty when one is enough. */
  readonly compositePrimary: readonly string[];

  /** Columns unique together. */
  readonly uniqueGroups: readonly string[][];

  /** Columns reached together. */
  readonly indexGroups: readonly string[][];

  constructor(readonly name: string, schema: SchemaView, targets = new ReferenceTargets()) {
    const configuration = this.configurationOf(schema);
    this.columns = Object.entries(schema.getFields())
      .filter(([, field]) => !Role.of(field).isCollection())
      .map(([fieldName, field]) => new Column(fieldName, field, targets, configuration?.[fieldName]));

    const primaries = this.columns.filter((column) => column.primary).map((column) => column.name);
    this.compositePrimary = primaries.length > 1 ? primaries : [];
    this.uniqueGroups = this.columnGroups(schema.getUnique());
    this.indexGroups = this.columnGroups(schema.getIndex());
  }

  /** The column of a field. */
  column(field: string): Column | undefined {
    return this.columns.find((column) => column.field === field);
  }

  /** Whether a key or an index holds this column. */
  isKeyed({ name, primary, unique, index }: Column): boolean {
    return primary || unique || index || [this.compositePrimary, ...this.indexGroups, ...this.uniqueGroups].some((group) => group.includes(name));
  }

  /** A reference is of the type of the key it holds, unless the entity states its own. */
  typeOf(column: Column, dialect: Dialect): string {
    const key = column.configuration?.columnType?.[dialect.name] === undefined ? column.references?.key : undefined;

    return dialect.columnType(key ?? column, key !== undefined || this.isKeyed(column));
  }

  /** Every index it asks for, a `unique()` field having one of its own. */
  indexes(): Index[] {
    const indexOn = (columns: readonly string[], unique: boolean): Index => ({ name: `${this.name}_${columns.join('_')}_idx`, columns, unique });

    return [
      ...this.columns.filter((column) => column.index || column.unique).map((column) => indexOn([column.name], column.unique)),
      ...this.indexGroups.map((group) => indexOn(group, false)),
    ];
  }

  /** `CREATE TABLE`, leaving out the foreign keys of `deferred`, whose target comes after it. */
  createSQL(dialect: Dialect, deferred: ReadonlySet<string> = new Set()): string {
    const { name, columns, compositePrimary, uniqueGroups } = this;
    let table = dialect.compiler.schema.createTable(name);
    if (dialect.skipsExistingTable) table = table.ifNotExists();

    for (const column of columns) {
      table = table.addColumn(column.name, sql.raw(this.typeOf(column, dialect)) as never, (builder) => {
        const withKey = column.primary && compositePrimary.length === 0 ? builder.primaryKey() : builder;
        const withNullability = column.nullable ? withKey : withKey.notNull();
        const withDefault = column.default === undefined ? withNullability : withNullability.defaultTo(dialect.defaultOf(column));

        return deferred.has(column.name) || !dialect.readsColumnReferences ? withDefault : this.withReference(withDefault, column);
      });
    }
    for (const { name: own, references } of dialect.readsColumnReferences ? [] : columns.filter((column) => column.references && !deferred.has(column.name))) {
      const { table: target, column, onDelete } = references!;
      table = table.addForeignKeyConstraint(this.referenceName(own), [own as never], target, [column], (constraint) => (onDelete ? constraint.onDelete(onDelete) : constraint));
    }
    if (compositePrimary.length > 0) table = table.addPrimaryKeyConstraint(`${name}_pk`, compositePrimary as never);
    for (const group of uniqueGroups) table = table.addUniqueConstraint(`${name}_${group.join('_')}_unique`, group as never);
    for (const column of columns) {
      const check = column.check(dialect);
      if (check) table = table.addCheckConstraint(`${name}_${column.name}_check`, check);
    }

    return table.compile().sql;
  }

  addColumnSQL(column: Column, dialect: Dialect): string {
    return dialect.compiler.schema.alterTable(this.name)
      .addColumn(column.name, sql.raw(this.typeOf(column, dialect)) as never, (builder) => {
        const withDefault = column.default === undefined ? builder : builder.defaultTo(dialect.defaultOf(column));
        const withNullability = column.nullable ? withDefault : withDefault.notNull();
        const withForeignKey = dialect.readsColumnReferences ? this.withReference(withNullability, column) : withNullability;
        const check = column.check(dialect);

        return check ? withForeignKey.check(check) : withForeignKey;
      })
      .compile().sql;
  }

  createIndexSQL({ name, columns, unique }: Index, dialect: Dialect): string {
    let index = dialect.compiler.schema.createIndex(name).on(this.name).columns([...columns]);
    if (unique) index = index.unique();
    if (dialect.skipsExistingIndex) index = index.ifNotExists();

    return index.compile().sql;
  }

  /** The foreign key of a column whose target was created after this table. */
  addReferenceSQL({ name, references }: Column, dialect: Dialect): string {
    const { table, column, onDelete } = references!;
    const constraint = dialect.compiler.schema.alterTable(this.name)
      .addForeignKeyConstraint(this.referenceName(name), [name], table, [column]);

    return (onDelete ? constraint.onDelete(onDelete) : constraint).compile().sql;
  }

  private referenceName(column: string): string {
    return `${this.name}_${column}_fk`;
  }

  private withReference(builder: ColumnDefinitionBuilder, { references }: Column): ColumnDefinitionBuilder {
    if (!references) return builder;
    const reference = builder.references(`${references.table}.${references.column}`);

    return references.onDelete ? reference.onDelete(references.onDelete) : reference;
  }

  private columnGroups(groups: readonly (readonly string[])[]): string[][] {
    const names = new Set(this.columns.map((column) => column.name));

    return groups.map((group) => group.map(SqlName.column)).filter((group) => group.every((column) => names.has(column)));
  }

  private configurationOf(schema: SchemaView) {
    const configuration = schema.getAdapters().sql;
    const refusal = configuration && sqlEntries.refusalOf(configuration, [`${schema.name}.adapters.sql`]);
    if (refusal) throw new BootError({ code: 'entity-adapter-invalid', subject: dotted(refusal.path), message: refusal.message });

    return configuration;
  }
}
