import type { SchemaView } from '@fougere/schema';
import { anchorOf } from './anchorOf.js';
import { partsOf, subjectKeyOf } from './SubjectKey.js';

/**
 * What a constructor asks for: the type it names, then its arguments, an entity as its class and anything else by name.
 * Ex: `['Repository', Post]`, `['Facade', 'PostHandler']`, `'Clock'`.
 */
export type Dependency = string | readonly [string, ...Argument[]];
type Argument = SchemaView | Dependency;

/** What the parameters of a generic class stand for, by name. */
export type Arguments = ReadonlyMap<string, Argument>;

const isSchema = (value: Argument): value is SchemaView => typeof value === 'function';

/** The types that read an entity's rows, so a view asks for those of the entity it is cut from. */
const READS_ROWS = new Set(['Repository', 'Storage']);

/** The container key of a dependency, spelled as the type is written. */
export function keyOf(dependency: Argument): string {
  if (typeof dependency === 'string') return dependency;
  if (isSchema(dependency)) return dependency.name;
  const [type, ...args] = dependency;

  return subjectKeyOf(type, ...args.map((one) => keyOf(isSchema(one) && READS_ROWS.has(type) ? anchorOf(one) : one)));
}

/** A dependency written as one text, `'Repository<Post>'`, with its arguments apart. */
export function parsed(dependency: Dependency): Dependency {
  const parts = typeof dependency === 'string' ? partsOf(dependency) : undefined;
  if (!parts) return dependency;
  const [type, ...args] = parts;

  return [type, ...args.map(parsed)];
}

/** What a generic class asks for, once its parameters stand for something. */
export function boundTo(dependency: Argument, args: Arguments): Argument {
  if (typeof dependency === 'string') {
    return args.get(dependency) ?? dependency.replace(/[\w$]+/g, (name) => keyOf(args.get(name) ?? name));
  }
  if (isSchema(dependency)) return dependency;
  const [type, ...own] = dependency;

  return [type, ...own.map((one) => boundTo(one, args))];
}
