import { lowerFirst, type SchemaView } from '@fougere/schema';
import { entitiesKeptBy } from '../prefab/Repository.js';
import type { FrondDescriptor } from './FrondDescriptor.js';

/** The one entity a class extending `Repository` keeps the rows of, read in its frond — `undefined` for an aggregate or any other class. */
export function keptEntityOf(frond: Pick<FrondDescriptor, 'entities'>, entry: Parameters<typeof entitiesKeptBy>[0]): SchemaView | undefined {
  const [kept, ...more] = entitiesKeptBy(entry);
  if (!kept || more.length > 0) return undefined;

  return frond.entities.find((entity) => entity.name === lowerFirst(kept))?.entityClass;
}
