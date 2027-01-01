import { Role, type SchemaView } from '@fougere/schema';
import { Sample } from './Sample.js';
import type { SampleOptions } from './SampleOptions.js';

/** The rows a run creates of one entity, one after the other: alike, but where two may not be. */
export class SampleRows {
  private static readonly ATTEMPTS = 100;

  private static readonly drawn = new WeakMap<
    SchemaView,
    { count: number; taken: Set<string> }
  >();

  /** The fields no two rows share, alone or together. */
  readonly distinct: ReadonlySet<string>;

  constructor(
    private readonly entity: SchemaView,
    private readonly given: Record<string, unknown> = {},
    private readonly options: SampleOptions = {},
  ) {
    const fields = Object.entries(entity.getFields());
    const keys = fields
      .filter(([, field]) => new Role(field).primary || new Role(field).unique)
      .map(([name]) => name);
    this.distinct = new Set([...keys, ...entity.getUnique().flat()]);
  }

  next(): Record<string, unknown> {
    const row = this.at(0);
    const other = this.untaken();

    return Object.fromEntries(
      Object.keys(row).map((name) => [
        name,
        this.distinct.has(name) ? other[name] : row[name],
      ]),
    );
  }

  /** The next draw whose unique fields no earlier row had: two seeds may well give one short text. */
  private untaken(): Record<string, unknown> {
    const drawn = SampleRows.drawn.get(this.entity) ?? {
      count: 0,
      taken: new Set<string>(),
    };
    SampleRows.drawn.set(this.entity, drawn);

    for (let attempt = 1; ; attempt++) {
      const row = this.at(drawn.count++);
      const values = Object.keys(row)
        .filter((name) => this.distinct.has(name) && !(name in this.given))
        .map((name) => `${name}: ${JSON.stringify(row[name])}`);
      if (attempt < SampleRows.ATTEMPTS && values.some((value) => drawn.taken.has(value)))
        continue;
      for (const value of values) drawn.taken.add(value);

      return row;
    }
  }

  private at(nth: number): Record<string, unknown> {
    const seed = this.options.seed ?? Sample.seedOf(this.entity.name ?? 'anonymous');

    return new Sample(this.entity, {
      seed: seed + nth * Object.keys(this.entity.getFields()).length,
    }).input(this.given);
  }
}
