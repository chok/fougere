import { BootError, Runtime, type Values } from '@fougere/core';
import { FieldSet, Shapes, type Fields, type SchemaView } from '@fougere/schema';

export type Variables = Readonly<Record<string, string | undefined>>;

/**
 * Reads an entity off the environment: one variable per field.
 * Ex: `MEILI_KEY`, and `ENTITY_KEY_FIELD` for rows.
 *
 * Documented: [values](https://fougere.dev/docs/data/values).
 */
export class Env {
  constructor(private readonly variables: Variables = Runtime.env) {}

  /** The value of `name`, its fields read as their shapes say — absent when no variable is set. */
  value(entity: SchemaView, name: string): Values | undefined {
    const fields = entity.getFields();
    const read = Object.entries(fields).flatMap(([field, declared]) => {
      const text = this.variables[this.variable(name, field)];

      return text === undefined
        ? []
        : [[field, Shapes.fromText(declared.shape, text)] as const];
    });

    return read.length > 0 ? Object.fromEntries(read) : undefined;
  }

  /** The variable a field is read from — `MEILI_URL`, or `MEILI_BOOKS_URL` for the row `books`. */
  variable(name: string, field: string, key?: string): string {
    return [
      Env.spell(name),
      ...(key === undefined ? [] : [key.toUpperCase()]),
      Env.spell(field),
    ].join('_');
  }

  /** What reads every row of `name`, its fields judged when it is made. */
  rows(entity: SchemaView, name: string): () => Map<string, Values> {
    const fields = Env.rowFields(entity.getFields(), name);

    return () => this.read(entity, name, fields);
  }

  /** Where a value is changed, or one of its fields. Ex: `MEILI_*`, `MEILI_KEY`. */
  place(name: string, field?: string): string {
    return field === undefined ? `${Env.spell(name)}_*` : this.variable(name, field);
  }

  /** Ex: `bookCard` is `BOOK_CARD`. */
  private static spell(name: string): string {
    return name.replace(/[A-Z]/g, (letter) => `_${letter}`).toUpperCase();
  }

  private read(
    entity: SchemaView,
    name: string,
    fields: (readonly [string, string])[],
  ): Map<string, Values> {
    const primary = new FieldSet(entity.getFields()).primary;
    const prefix = `${Env.spell(name)}_`;
    const rows = new Map<string, Values>();

    for (const [variable, text] of Object.entries(this.variables)) {
      if (text === undefined || !variable.startsWith(prefix)) continue;
      const rest = variable.slice(prefix.length);
      const found = fields.find(([, suffix]) => rest.endsWith(`_${suffix}`));
      if (!found) continue;
      const [field, suffix] = found;
      const key = rest.slice(0, -(suffix.length + 1)).toLowerCase();
      const row = rows.get(key) ?? (primary === undefined ? {} : { [primary]: key });
      row[field] = Shapes.fromText(entity.getFields()[field]!.shape, text);
      rows.set(key, row);
    }

    return rows;
  }

  private static rowFields(fields: Fields, name: string): (readonly [string, string])[] {
    const primary = new FieldSet(fields).primary;
    const suffixes = Object.keys(fields)
      .filter((field) => field !== primary)
      .map((field) => [field, Env.spell(field)] as const);
    for (const [field, suffix] of suffixes) {
      const longer = suffixes.find(
        ([other, otherSuffix]) => other !== field && otherSuffix.endsWith(`_${suffix}`),
      );
      if (longer) {
        throw new BootError({
          code: 'variable-ambiguous',
          subject: `${name}.${longer[0]}`,
          message:
            `source 'env': ${name}.${longer[0]} ends like ${name}.${field} (${longer[1]}, ${suffix}), so a variable naming ` +
            `a row could be read as either. Rename one of them.`,
        });
      }
    }

    return suffixes.sort(([, a], [, b]) => b.length - a.length);
  }
}
