import type { SchemaView } from '@fougere/schema';

/** The entities a query reads, under the names it calls them by. */
export type QueriedEntities = Record<string, SchemaView & (abstract new (...args: never[]) => unknown)>;

/**
 * What `client({ … })` answers over the rows it was given — an adapter writes its own query builder here.
 *
 * Documented: [the underlying client](https://fougere.dev/docs/extending/source-adapter#use-the-underlying-client).
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
export interface FougereClient<Rows> {}

/** The client typed by the entities it was asked for. */
export type ClientOf<E extends QueriedEntities> = FougereClient<{ [Name in keyof E]: InstanceType<E[Name]> }>;
