/** An entry of `sources:` as this reader sees it — what its own adapter declared, nothing added. */
export interface SourceEntry {
  type: string;
  path?: string;
  url?: string;
  rows?: string[];
  values?: string[];
}

/** One source of the app, as DuckDB opens it to read. */
export class AttachedSource {
  private static readonly READABLE: Readonly<
    Record<string, { extension: string; at: 'path' | 'url' }>
  > = {
    sqlite: { extension: 'sqlite', at: 'path' },
    pg: { extension: 'postgres', at: 'url' },
    mysql: { extension: 'mysql', at: 'url' },
  };

  readonly target: string;

  private readonly extension: string;

  constructor(
    readonly name: string,
    entry: SourceEntry,
  ) {
    const readable = AttachedSource.READABLE[entry.type];
    if (!readable) {
      throw new Error(
        `source '${name}' is ${entry.type}, which DuckDB cannot read. It reads ` +
          `${Object.keys(AttachedSource.READABLE).join(', ')}: copy the rows into one of those, or read them through their own repository.`,
      );
    }
    const target = entry[readable.at];
    if (!target)
      throw new Error(`source '${name}' has no path or url, so DuckDB cannot open it.`);

    this.target = target;
    this.extension = readable.extension;
  }

  get statements(): string[] {
    const { extension, target } = this;

    return [
      `INSTALL ${extension}; LOAD ${extension};`,
      `ATTACH '${target.replaceAll("'", "''")}' AS ${this.alias} (TYPE ${extension}, READ_ONLY);`,
    ];
  }

  /** A table of it, as a query names it. */
  table(name: string): string {
    return `${this.alias}.${AttachedSource.quote(name)}`;
  }

  private get alias(): string {
    return AttachedSource.quote(`source_${this.name}`);
  }

  private static quote(identifier: string): string {
    return `"${identifier.replaceAll('"', '""')}"`;
  }
}
