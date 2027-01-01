import { Graph } from '@fougere/graph';
import { RelationGraph } from '../descriptor/RelationGraph.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { SeedEntry } from '../descriptor/SeedEntry.js';
import type { App } from './App.js';
import { SeedRows } from './SeedRows.js';

/**
 * The rows an app starts with.
 *
 * Documented: [seeds](https://fougere.dev/docs/data/seeds).
 */
export class Seeds {
  constructor(
    readonly entries: readonly SeedEntry[],
    /** Ex: `[['user', 'team', 'user']]` when each names the other by `ref()`. */
    readonly cycles: readonly string[][] = [],
  ) {}

  /** Those of these fronds, a `ref()` target before its referrer. */
  static in(fronds: FrondDescriptor[]): Seeds {
    const byEntity = Map.groupBy(
      fronds.flatMap((frond) => frond.seeds),
      ({ entityName }) => entityName,
    );
    const relations = new RelationGraph(Fronds.list(fronds).schemas());
    const waiting = new Graph();
    for (const entity of byEntity.keys()) waiting.add(entity);
    for (const entity of byEntity.keys()) {
      for (const { to, label } of relations.edgesFrom(entity)) {
        if (to !== entity && byEntity.has(to)) waiting.connect(entity, to, label);
      }
    }

    return new Seeds(
      waiting.order().flatMap((entity) => byEntity.get(entity) ?? []),
      waiting.cycles(),
    );
  }

  /** Written in the order given, an entity that has rows being left as it is. */
  async plant(app: App, report: (message: string) => void = () => {}): Promise<void> {
    const schemas = Fronds.list(app.fronds).schemas();
    for (const { entityName, data } of this.entries) {
      const storage = app.storageFor(entityName);
      if (!storage) {
        report(`  ${entityName}: no storage in this process — skipping seed`);
        continue;
      }
      const rows = new SeedRows(entityName, storage, schemas.get(entityName));
      const existing = await rows.existing();
      if (existing > 0) {
        report(`  ${entityName}: skipped (${existing} exist)`);
        continue;
      }
      const records =
        typeof data === 'function'
          ? await data(<T>(name: string) => app.resolve<T>(name + 'Handler'))
          : data;
      const planted = await rows.plant(records);
      report(
        `  ${entityName}: ${planted ? `${records.length} records` : 'skipped (another process planted it)'}`,
      );
    }
  }
}
