import type { SchemaView } from '@fougere/schema';

/**
 * What a constructor asks for: the type it names, then its arguments, an entity as its class and anything else by name.
 * Ex: `['Repository', Post]`, `['Facade', 'PostHandler']`, `'Clock'`.
 */
export type Dependency = string | readonly [string, ...Argument[]];
export type Argument = SchemaView | Dependency;

/** What the parameters of a generic class stand for, by name. */
export type Arguments = ReadonlyMap<string, Argument>;
