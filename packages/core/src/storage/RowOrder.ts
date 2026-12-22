import type { Values } from './Values.js';

/** The order rows held in memory come out in, the one an engine would give them. */
export class RowOrder {
  constructor(private readonly primary: string) {}

  /** What a value is compared by: a date by its instant. */
  static valueOf(value: unknown): number {
    return value instanceof Date ? value.getTime() : value as number;
  }

  byField(rows: readonly Values[], field: string, direction: 'asc' | 'desc' = 'asc'): Values[] {
    const sign = direction === 'desc' ? -1 : 1;

    return rows.toSorted((one, other) => sign * this.compare(one[field], other[field]));
  }

  byKey(rows: readonly Values[]): Values[] {
    return rows.toSorted((one, other) => this.compareKeys(one[this.primary], other[this.primary]));
  }

  /** The rows whose key comes after this one. */
  after(rows: readonly Values[], key: unknown): Values[] {
    return rows.filter((row) => this.compareKeys(row[this.primary], key) > 0);
  }

  /** What is not there comes first. */
  private compare(one: unknown, other: unknown): number {
    const isAbsent = (value: unknown) => value === null || value === undefined;
    if (isAbsent(one)) return isAbsent(other) ? 0 : -1;
    if (isAbsent(other)) return 1;
    const [held, against] = [RowOrder.valueOf(one), RowOrder.valueOf(other)];

    return held === against ? 0 : held < against ? -1 : 1;
  }

  private compareKeys(one: unknown, other: unknown): number {
    if (typeof one === 'number') return one - Number(other);
    const [held, against] = [String(one), String(other)];

    return held === against ? 0 : held < against ? -1 : 1;
  }
}
