import { ConfigEntry, Findings, Logger } from '@fougere/core';
import { lowerFirst } from '@fougere/core/contract';
import { createMemorySource } from '@fougere/adapter-memory';
import type { SourceEntities } from './SourceEntities.js';

type Placed = Record<string, SourceEntities>;

/** Which source holds each entity, as rows or as one value; two that list the same one refuse. */
export class SourceHomes {
  private static readonly MEMORY = 'memory';

  /** Every source by its name, the memory standing in for a missing one included. */
  readonly sources: Placed;

  /** The source holding what no other lists. */
  readonly fallback: string | undefined;

  private readonly rows: ReadonlyMap<string, string>;

  private readonly values: ReadonlyMap<string, string>;

  constructor(placed: Placed) {
    this.refuseRowsAndValues(placed);
    this.fallback = this.fallbackOf(placed);
    this.sources =
      this.fallback === undefined || placed[this.fallback]
        ? placed
        : { ...placed, [this.fallback]: { source: createMemorySource() } };
    this.rows = this.homesOf('rows');
    this.values = this.homesOf('values');
  }

  /** The names of every source, the fallback first. */
  get names(): string[] {
    const { fallback } = this;
    const others = Object.keys(this.sources).filter((name) => name !== fallback);

    return fallback === undefined ? others : [fallback, ...others];
  }

  ofRows(entity: string): string | undefined {
    return this.rows.get(lowerFirst(entity)) ?? this.fallback;
  }

  ofValue(entity: string): string | undefined {
    return this.values.get(lowerFirst(entity));
  }

  hasValues(): boolean {
    return this.values.size > 0;
  }

  holdsValues(source: string): boolean {
    return [...this.values.values()].includes(source);
  }

  /** The writable source listing no rows, one that lists only values giving way to another; memory when none lists any. */
  private fallbackOf(placed: Placed): string | undefined {
    const entries = Object.entries(placed).filter(
      ([, { rows, readOnly }]) => rows === undefined && !readOnly,
    );
    const withoutValues = entries.filter(([, { values }]) => values === undefined);
    const unlisted = (withoutValues.length > 0 ? withoutValues : entries).map(
      ([name]) => name,
    );
    if (unlisted.length > 1) {
      new ConfigEntry('sources').refuse(
        'source-default-ambiguous',
        `${unlisted.map((name) => `'${name}'`).join(' and ')} list no rows, so Fougere cannot tell which one ` +
          'holds the rest. Give all but one of them a rows: list.',
      );
    }
    if (unlisted.length === 1) return unlisted[0];
    if (Object.values(placed).some(({ rows }) => rows !== undefined)) return undefined;

    this.warnOfMemory(Object.keys(placed).length === 0);

    return SourceHomes.MEMORY;
  }

  private warnOfMemory(hasNoSource: boolean): void {
    const findings = new Findings(new Logger('storage'));
    findings.push({
      severity: 'warning',
      code: 'rows-in-memory',
      message: hasNoSource
        ? 'No sources: rows are kept in memory and lost on exit.'
        : 'No source holds rows: they are kept in memory and lost on exit.',
    });
    findings.settle();
  }

  private homesOf(list: 'rows' | 'values'): Map<string, string> {
    const homes = new Map<string, string>();
    for (const [name, placement] of Object.entries(this.sources)) {
      for (const entity of placement[list] ?? []) {
        const other = homes.get(lowerFirst(entity));
        if (other !== undefined) {
          new ConfigEntry(`sources.${name}`).refuse(
            'entity-in-two-sources',
            `'${entity}' is listed in ${list === 'values' ? 'the values: of both' : 'both'} '${other}' and '${name}'. Keep it in one.`,
          );
        }
        homes.set(lowerFirst(entity), name);
      }
    }

    return homes;
  }

  private refuseRowsAndValues(placed: Placed): void {
    const listing = (list: 'rows' | 'values') =>
      Object.entries(placed).flatMap(([name, placement]) =>
        (placement[list] ?? []).map((entity) => ({ name, entity })),
      );
    const values = new Map(
      listing('values').map(({ name, entity }) => [lowerFirst(entity), name]),
    );
    for (const { name, entity } of listing('rows')) {
      const other = values.get(lowerFirst(entity));
      if (other === undefined) continue;

      new ConfigEntry(`sources.${name}`).refuse(
        'entity-rows-and-value',
        `'${entity}' is listed in the rows: of '${name}' and the values: of '${other}'. ` +
          'An entity is rows or one value, not both — keep it in one list.',
      );
    }
  }
}
