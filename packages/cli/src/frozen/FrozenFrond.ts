import { join } from 'node:path';
import type { FrondDescriptor } from '@fougere/core';
import { EntityShapes } from './EntityShapes.js';
import { FrozenVersions } from './FrozenVersions.js';

/** A frond that holds entities: as they are today, and as each version recorded them. */
export class FrozenFrond {
  readonly name: string;

  readonly shapes: EntityShapes;

  readonly versions: FrozenVersions;

  constructor(frond: FrondDescriptor, directory: string) {
    this.name = frond.name;
    this.shapes = new EntityShapes(frond.entities);
    this.versions = new FrozenVersions(join(frond.source.path, directory));
  }

  static among(fronds: readonly FrondDescriptor[], directory: string): FrozenFrond[] {
    return fronds
      .filter((frond) => frond.entities.length > 0)
      .map((frond) => new FrozenFrond(frond, directory));
  }

  /** Why a shared database may not follow this frond yet: what its last version does not hold. */
  async refusals(): Promise<{ entity: string; field: string; reason: string }[]> {
    const last = await this.versions.last();
    if (!last)
      return [
        {
          entity: this.name,
          field: '*',
          reason:
            'never frozen — fougere freeze v1, or migrate --latest on a local database',
        },
      ];

    const { entities, entitiesAdded, entitiesRemoved } = this.shapes.diffFrom(
      last.bundle,
    );

    return [...Object.keys(entities), ...entitiesAdded, ...entitiesRemoved].map(
      (entity) => ({
        entity,
        field: '*',
        reason: `changed since ${last.name} — freeze it (fougere freeze <version>), or migrate --latest on a local database`,
      }),
    );
  }
}
