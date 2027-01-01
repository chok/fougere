import type { SchemaView } from '@fougere/schema';

/** The entities a query reads, under the names it calls them by. */
export type QueriedEntities = Record<
  string,
  SchemaView & (abstract new (...args: never[]) => unknown)
>;

/**
 * What `client({ … })` answers over the rows it was given — an adapter writes its own query builder here.
 *
 * Documented: [the underlying client](https://fougere.dev/docs/extending/source-adapter#use-the-underlying-client).
 */
// @ts-ignore TS6196 -- `Rows` is read by the adapter that augments it
export interface FougereClient<Rows> {} // oxlint-disable-line no-unused-vars

/** The client typed by the entities it was asked for. */
export type ClientOf<E extends QueriedEntities> = FougereClient<{
  [Name in keyof E]: InstanceType<E[Name]>;
}>;
