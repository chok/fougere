import type { Field, SchemaView, TypeNode } from '@fougere/schema';

export type Primitive = 'string' | 'number' | 'boolean';

/**
 * A type no value stands for, kept as it is written: a refusal quotes it.
 * Ex: `{ raw: '{ carrier: string }' }`.
 */
export interface RawType {
  raw: string;
  /** The first thing in it that is not data: its path and its type. */
  notData?: string;
}

/**
 * What a parameter is: a schema, a field of an entity, a primitive, a rule of its own, a list of either, or a type core has a marker for.
 * Ex: `Post`, `[Post, 'title']`, `'string'`, `oneOf('small', 'large')`, `Create(Post)`, `State`.
 */
export type DeclaredType =
  | SchemaView
  | readonly [SchemaView, string]
  | readonly [SchemaView | Primitive | Field | RawType]
  | Primitive
  | Field
  | TypeNode
  | RawType;

/** A parameter, required unless it says otherwise. */
export type DeclaredParam =
  | DeclaredType
  | { type: DeclaredType; optional?: true; nullable?: true };

/**
 * What an operation answers: one, several, or a type core has a marker for — `optional` when there may be none.
 * Ex: `Post`, `[Post]`, `Page(Post)`, `{ type: Post, optional: true }`, `'boolean'`.
 */
export type DeclaredOutput = Exclude<DeclaredParam, readonly [SchemaView, string]>;

/** The parameters of a method, by name, in the order it takes them. */
export type DeclaredParams = Record<string, DeclaredParam>;
