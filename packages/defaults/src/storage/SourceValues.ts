import {
  FOUGERE_VALUE,
  FougereValue,
  type Source,
  type ValueSources,
} from '@fougere/core';
import type { SchemaView } from '@fougere/schema';
import type { SourceHomes } from './SourceHomes.js';

type Rows = ReturnType<Source['storageFactory']>;

/** The entities held as one value each: in a place of the source's own, else in the row named after them. */
export class SourceValues {
  private readonly rows = new Map<Source, Rows>();

  constructor(private readonly homes: SourceHomes) {}

  /** As `createApp` takes them. */
  get reading(): ValueSources {
    return {
      sourceOf: (entity) => this.homes.ofValue(entity),
      read: (name, entity) => this.read(name, entity),
      where: (name, entity, field) => this.where(name, entity, field),
    };
  }

  private async read(
    name: string,
    entity: SchemaView,
  ): Promise<Record<string, unknown> | undefined> {
    const source = this.sourceOf(name);
    if (source.value) return source.value(entity, name);
    const row = (await this.rowsIn(source).findById(name)) as {
      value?: Record<string, unknown>;
    } | null;

    return row?.value;
  }

  private where(name: string, entity: SchemaView, field?: string): string {
    const place =
      this.sourceOf(name).valueAt?.(entity, name, field) ??
      `the ${FOUGERE_VALUE} row '${name}'`;

    return `sources.${this.homes.ofValue(name)}, ${place}`;
  }

  private sourceOf(name: string): Source {
    return this.homes.sources[this.homes.ofValue(name)!]!.source;
  }

  private rowsIn(source: Source): Rows {
    const rows =
      this.rows.get(source) ?? source.storageFactory(FougereValue, FOUGERE_VALUE);
    this.rows.set(source, rows);

    return rows;
  }
}
