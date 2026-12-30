import { SeedRows } from './SeedRows.js';
import { Graph } from '@fougere/graph';
import { relationGraph } from '../descriptor/relationGraph.js';
import type { FrondDescriptor } from '../descriptor/FrondDescriptor.js';
import { Fronds } from '../descriptor/Fronds.js';
import type { SeedEntry } from '../descriptor/SeedEntry.js';
import type { SeedFactory } from '../descriptor/SeedFactory.js';
import type { App } from './App.js';
import type { Extension } from './Extension.js';

/** What the ordering satisfied, and what no order can. */
interface SeedOrder {
  ordered: SeedEntry[];
  /** Seeds naming each other by `ref()`, and those waiting on them — no order plants them all. */
  blocked: SeedEntry[];
}

/** Seeds in dependency order: a `ref()` target before its referrer. */
export function orderSeeds(fronds: FrondDescriptor[]): SeedOrder {
  const seeded = new Map<string, SeedEntry[]>();
  for (const seed of fronds.flatMap((frond) => frond.seeds)) {
    seeded.set(seed.entityName, [...seeded.get(seed.entityName) ?? [], seed]);
  }

  const relations = relationGraph(Fronds.list(fronds).schemas());
  const waiting = new Graph();
  for (const entity of seeded.keys()) waiting.add(entity);
  for (const entity of seeded.keys()) {
    for (const { to, label } of relations.edgesFrom(entity)) {
      if (seeded.has(to)) waiting.connect(entity, to, label);
    }
  }

  const { ordered, blocked } = waiting.order();
  const seedsOf = (entities: string[]) => entities.flatMap((entity) => seeded.get(entity)!);

  return { ordered: seedsOf(ordered), blocked: seedsOf(blocked) };
}

/**
 * Plants seeds in the order given, through the storage.
 *
 * Documented: [seeds](https://fougere.dev/docs/data/seeds).
 */
export async function runSeeds(
  app: App,
  seeds: SeedEntry[],
  report: (message: string) => void = () => {},
): Promise<void> {
  const schemas = Fronds.list(app.fronds).schemas();
  for (const seed of seeds) {
    const storage = app.storageFor(seed.entityName);
    if (!storage) {
      report(`  ${seed.entityName}: no storage in this process — skipping seed`);
      continue;
    }

    const rows = new SeedRows(seed.entityName, storage, schemas.get(seed.entityName));
    const existing = await rows.existing();
    if (existing > 0) {
      report(`  ${seed.entityName}: skipped (${existing} exist)`);
      continue;
    }

    const resolve = <T>(name: string) => app.resolve<T>(name + 'Handler');
    const data = typeof seed.data === 'function' ? await (seed.data as SeedFactory)(resolve) : seed.data;

    const planted = await rows.plant(data);
    report(`  ${seed.entityName}: ${planted ? `${data.length} records` : 'skipped (another process planted it)'}`);
  }
}

/** The boot's seeding step, named so a host can replace it. */
export function seeding(report?: (message: string) => void): Extension {
  return {
    name: 'seeds',
    up: async (app: App) => {
      const { ordered, blocked } = orderSeeds(app.fronds);
      if (blocked.length > 0) {
        report?.(
          `  ${blocked.map((seed) => seed.entityName).join(', ')}: some name each other by ref(), and no order `
          + 'plants them all — planted in the order they are declared, and the source answers for the rest',
        );
      }

      const seeds = [...ordered, ...blocked];
      if (seeds.length > 0) await runSeeds(app, seeds, report);
    },
  };
}
