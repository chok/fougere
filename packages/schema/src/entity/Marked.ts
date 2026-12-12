import type { Field } from '../field/Field.js';
import type { FIELDS } from '../field/Values.js';

export declare const SCHEMA: unique symbol;

export type FieldsOf<E> = E extends { [FIELDS]?(fields: infer F): void } ? F : never;

type MarksOf<E, K extends keyof FieldsOf<E>> = FieldsOf<E>[K] extends Field<unknown, infer M> ? M : never;

export type Marked<E, Mark extends string> = {
  [K in keyof FieldsOf<E>]: Mark extends MarksOf<E, K> ? K : never;
}[keyof FieldsOf<E>];

/** What `Create`, `Update` and `Insert` answer for a type that declares no fields. */
export type NotAnEntity = 'this is not an entity or a view of one';
