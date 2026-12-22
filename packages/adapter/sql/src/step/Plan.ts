import { sql, type Kysely } from 'kysely';
import type { Change as ShapeChange, SetDiff } from '@fougere/schema';
import { dequal } from 'dequal';
import { compiler } from '../ddl/SqlSink.js';
import { columnTypeFor, resolveDialect } from '../dialect/Dialect.js';
import type { DialectName } from '../dialect/DialectName.js';
import { isKeyed, toSnakeCase, toTableName, type TableDef } from '../table/TableDef.js';
import type { StepChange } from './StepChange.js';
import type { Refusal } from './Refusal.js';
import type { PlanOptions } from './PlanOptions.js';

export interface Plan {
  changes: StepChange[];
  /** What the DDL may not decide alone; empty means the step can run whole. */
  refusals: Refusal[];
  /** Columns a step removed and another declaration of the table still holds, so nothing drops them. */
  kept: { table: string; column: string }[];
}

/** Collapse a chain of steps into one, following each field through its renames. */
export function collapseChain(steps: readonly SetDiff[]): SetDiff {
  const entities: SetDiff['entities'] = {};
  const added: string[] = [];
  const removed: string[] = [];

  for (const step of steps) {
    added.push(...step.entitiesAdded);
    removed.push(...step.entitiesRemoved);
    for (const [entity, answer] of Object.entries(step.entities)) {
      const entry = (entities[entity] ??= { changes: [], ambiguous: [] });
      entry.ambiguous.push(...answer.ambiguous);
      for (const change of answer.changes) compose(entry.changes, change);
    }
  }

  return { entities, entitiesAdded: [...new Set(added)], entitiesRemoved: [...new Set(removed)] };
}

function compose(held: ShapeChange[], change: ShapeChange): void {
  if (change.kind === 'renamed') {
    const at = held.findIndex((each) => each.kind === 'renamed' && each.to === change.from);
    if (at === -1) {
      held.push(change);

      return;
    }
    const first = held[at] as Extract<ShapeChange, { kind: 'renamed' }>;
    if (first.from === change.to) held.splice(at, 1);
    else held[at] = { ...first, to: change.to };

    return;
  }

  const field = 'field' in change ? change.field : undefined;
  const at = held.findIndex((each) => each.kind === 'renamed' && each.to === field);
  if (at === -1) {
    held.push(change);

    return;
  }

  const origin = held[at] as Extract<ShapeChange, { kind: 'renamed' }>;
  if (change.kind === 'removed') held.splice(at, 1);
  held.push({ ...change, field: origin.from });
}

/** Turn a frozen step into what the tables must do, and what nobody may decide for you. */
export function planStep(step: SetDiff, tables: TableDef[], options: PlanOptions = {}): Plan {
  const resolve = options.tableName ?? toTableName;
  const actual = options.actual;
  const byName = new Map(tables.map((table) => [table.name, table]));
  const changes: StepChange[] = [];
  const refusals: Refusal[] = [];
  const kept: Plan['kept'] = [];

  for (const [entity, answer] of Object.entries(step.entities)) {
    const table = resolve(entity);
    if (!byName.has(table)) {
      refusals.push({ entity, field: '*', reason: `no table '${table}' in this app — did the entity move?` });
      continue;
    }

    const renames = answer.changes.filter((change) => change.kind === 'renamed');
    for (const change of answer.changes) {
      const decided = realise(entity, table, change, byName.get(table)!, renames, options.dialect);
      if ('reason' in decided) refusals.push(decided);
      else if (decided.kept) kept.push(decided.kept);
      else if (decided.change && !(actual && done(decided.change, actual.get(table))) && isStatement(decided.change, options.dialect)) changes.push(decided.change);
    }
  }

  return { changes, refusals, kept };
}

function realise(
  entity: string,
  table: string,
  change: ShapeChange,
  target: TableDef,
  renames: readonly Extract<ShapeChange, { kind: 'renamed' }>[],
  dialect?: DialectName,
): { change?: StepChange; kept?: Plan['kept'][number] } | Refusal {
  switch (change.kind) {
    case 'renamed':
      return { change: { kind: 'renameColumn', table, from: toSnakeCase(change.from), to: toSnakeCase(change.to) } };

    case 'removed':
      if (target.columns.some((column) => column.field === change.field)) return { kept: { table, column: toSnakeCase(change.field) } };

      return { change: { kind: 'dropColumn', table, column: toSnakeCase(change.field) } };

    case 'added': {
      if (!change.required) return {};
      const column = target.columns.find((each) => each.field === change.field);
      if (column?.default !== undefined) return {};

      return {
        entity,
        field: change.field,
        reason: `required with no default — existing rows have nothing to hold. Declare one: default(…)`,
      };
    }

    case 'required':
      if (!change.to) return {}; // Loosening is the engine's business, and no row is at risk.

      return {
        entity,
        field: change.field,
        reason: `became required — rows written before it may hold nothing. Declare a default, or keep it optional`,
      };

    case 'retyped': {
      const rename = renames.find(({ from, to }) => from === change.field || to === change.field);
      const definition = target.columns.find((column) => column.field === (rename?.to ?? change.field));
      if (definition && isWidening(change)) {
        if (dialect === 'mssql' && isHeld(target, definition)) {
          return { entity, field: change.field, reason: `SQL Server alters no column a default, a CHECK or an index reads — drop it, widen the column, put it back` };
        }
        const before = rename ? toSnakeCase(rename.from) : definition.name;

        return { change: { kind: 'widenColumn', table, column: definition.name, before, definition } };
      }

      return {
        entity,
        field: change.field,
        reason: `type moved ${change.from.join('|')} → ${change.to.join('|')} — no conversion is derivable, write the migration`,
      };
    }

    case 'reshaped':
      return {
        entity,
        field: change.field,
        reason: `bounds moved — the facade enforces them, the table keeps its old CHECK until you migrate it`,
      };

    case 'restated':
      return restated(entity, change);
  }
}

function restated(entity: string, change: Extract<ShapeChange, { kind: 'restated' }>): { change?: StepChange } | Refusal {
  const refuse = (reason: string): Refusal => ({ entity, field: change.field, reason });

  if (change.axis === 'boundary') return {};

  if (change.axis === 'lifecycle') {
    const was = literalOf(change.from);
    const is = literalOf(change.to);
    if (was === is) return {};

    return refuse(`default moved ${show(was)} → ${show(is)} — the table keeps the old one, and nothing here alters a DEFAULT`);
  }

  const from = change.from ?? {};
  const to = change.to ?? {};
  if (from.primary !== to.primary) return refuse(`primary moved — a key is not something a step may take from live rows`);
  if (!dequal(from.unique, to.unique)) {
    return refuse(`unique group moved — rows already stored may contradict it, so it is declared and applied by hand`);
  }
  if (!dequal(from.relation, to.relation)) return refuse(`relation moved — a foreign key is a constraint, and nothing here alters one`);
  if (from.index && !to.index) return refuse(`index gone — nothing drops an index today, so the table keeps it`);

  return {};
}

function literalOf(rules: { create?: unknown } | undefined): unknown {
  const create = rules?.create;

  return create && typeof create === 'object' && 'value' in create ? (create as { value: unknown }).value : undefined;
}

const show = (value: unknown): string => (value === undefined ? 'none' : JSON.stringify(value));

/** Every value the column holds is still one, null included. */
function isWidening({ from, to }: Extract<ShapeChange, { kind: 'retyped' }>): boolean {
  return from.includes('integer') && dequal([...to].sort(), from.map((type) => (type === 'integer' ? 'number' : type)).sort());
}

function isHeld(table: TableDef, column: TableDef['columns'][number]): boolean {
  return column.default !== undefined || column.bounds !== undefined || isKeyed(table, column);
}

/** SQLite keeps a value under its own type, so an `integer` column already takes 1.5. */
function isStatement(change: StepChange, dialect: DialectName = 'sqlite'): boolean {
  return change.kind !== 'widenColumn' || dialect !== 'sqlite';
}

const INTEGER = /^(int|int4|integer)$/i;

function done(change: StepChange, columns: ReadonlyMap<string, string> | undefined): boolean {
  if (!columns) return true;
  if (change.kind === 'widenColumn') return !INTEGER.test(columns.get(change.column) ?? columns.get(change.before) ?? '');

  return change.kind === 'renameColumn' ? !columns.has(change.from) : !columns.has(change.column);
}

/** One statement per change — the same rule `migrate` follows: no driver here batches. */
export function stepSQL(change: StepChange, dialectName: DialectName = 'sqlite'): string {
  const alter = compiler(dialectName).schema.alterTable(change.table);
  if (change.kind === 'dropColumn') return alter.dropColumn(change.column).compile().sql;
  if (change.kind === 'widenColumn') return widenSQL(change, dialectName);
  if (dialectName === 'mssql') return `exec sp_rename '${change.table}.${change.from}', '${change.to}', 'COLUMN'`;

  return alter.renameColumn(change.from, change.to).compile().sql;
}

/** MySQL and SQL Server take the whole column again; what is not restated is lost. */
function widenSQL({ table, column, definition }: Extract<StepChange, { kind: 'widenColumn' }>, dialectName: DialectName): string {
  const type = columnTypeFor(resolveDialect(dialectName), definition, false);
  const alter = compiler(dialectName).schema.alterTable(table);
  if (dialectName === 'mssql') {
    return `alter table "${table}" alter column "${column}" ${type}${definition.nullable ? '' : ' not null'}`;
  }
  if (dialectName === 'pg') return alter.alterColumn(column, (altered) => altered.setDataType(sql.raw(type))).compile().sql;

  return alter.modifyColumn(column, sql.raw(type), (built) => {
    const filled = definition.default === undefined ? built : built.defaultTo(definition.default);

    return definition.nullable ? filled : filled.notNull();
  }).compile().sql;
}

/** Runs a step, or refuses it whole when the plan holds a refusal. */
export async function applyStep(plan: Plan, db: Kysely<any>, dialectName: DialectName = 'sqlite'): Promise<string[]> {
  if (plan.refusals.length > 0) {
    const named = plan.refusals.map((one) => `  ${one.entity}.${one.field} — ${one.reason}`).join('\n');
    throw new Error(`This migration step cannot run as it is:\n${named}`);
  }
  const run: string[] = [];
  for (const change of plan.changes) {
    const statement = stepSQL(change, dialectName);
    await sql.raw(statement).execute(db);
    run.push(statement);
  }

  return run;
}
