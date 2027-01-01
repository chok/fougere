/** Columns reached together, unique or not: one or several, on a new table as on one that holds rows. */
export class Index {
  constructor(
    readonly table: string,
    readonly columns: readonly string[],
    readonly unique: boolean,
  ) {}

  /** The name it is created under; one already there is recognized by its columns. */
  get name(): string {
    return `${this.table}_${this.columns.join('_')}_${this.unique ? 'unique' : 'idx'}`;
  }

  /** Whether another one does as much: a unique one reaches rows too, and what is unique together has no order. */
  isAnsweredBy(other: Index): boolean {
    if (other.table !== this.table || other.columns.length !== this.columns.length)
      return false;
    if (this.unique)
      return (
        other.unique && this.columns.every((column) => other.columns.includes(column))
      );

    return this.columns.every((column, at) => other.columns[at] === column);
  }
}
