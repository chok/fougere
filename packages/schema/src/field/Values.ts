import type { Field } from './Field.js';
import type { Fields } from './Fields.js';

export declare const FIELDS: unique symbol;

export type Values<TFields extends Fields> = {
  [K in keyof TFields]: TFields[K] extends Field<infer T, infer _> ? T : never;
};

/** A row of an entity, which keeps the fields it was declared with for `Primary`, `Create` and `Update` to read. */
export type Row<TFields extends Fields> = Values<TFields> & { [FIELDS]?(fields: TFields): void };
