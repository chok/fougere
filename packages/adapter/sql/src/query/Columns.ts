/** A field name as its column is called: `authorId` → `author_id`. */
export type ColumnName<
  Field extends string,
  Done extends string = '',
> = Field extends `${infer Letter}${infer Rest}`
  ? ColumnName<
      Rest,
      `${Done}${Letter extends Lowercase<Letter> ? Letter : `_${Lowercase<Letter>}`}`
    >
  : Done;

type Stored<Value> = Value extends undefined
  ? null
  : Value extends null | string | number
    ? Value
    : Value extends boolean
      ? boolean | number
      : Value extends Date
        ? Date | string
        : unknown;

/** An entity's columns, each value as the engine holds it: a date is text in SQLite and a `Date` in Postgres. */
export type Columns<Row> = {
  [Field in keyof Row & string as Row[Field] extends (...args: never[]) => unknown
    ? never
    : ColumnName<Field>]-?: Stored<Row[Field]>;
};
