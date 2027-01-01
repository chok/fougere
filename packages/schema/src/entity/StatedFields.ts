import type { FIELDS } from '../field/Values.js';

export type FieldsOf<E> = E extends { [FIELDS]?(fields: infer F): void } ? F : never;

/** The fields of an entity that state something on an axis. Ex: `Stating<Post, { role: { primary: true } }>`. */
type Stating<E, Axes> = {
  [K in keyof FieldsOf<E>]: FieldsOf<E>[K] extends Axes ? K : never;
}[keyof FieldsOf<E>];

export type KeyOf<E> = Stating<E, { role: { primary: true } }>;

export type CollectionsOf<E> = Stating<E, { role: { relation: { kind: 'many' } } }>;

/** Those a row may go without: a default, a date of the server, an id made for it. */
export type OptionalOf<E> = Stating<E, { lifecycle: { create: unknown } }>;

export type ImmutableOf<E> = Stating<E, { lifecycle: { update: 'forbidden' } }>;

export type ReadOnlyOf<E> =
  | Stating<E, { boundary: { in: 'closed' } } | { lifecycle: { create: 'now' } }>
  | CollectionsOf<E>;

export type NotAnEntity = 'this is not an entity or a view of one';
