/** One index of a table, by the name it is created and found under. */
export interface Index {
  name: string;
  columns: readonly string[];
  unique: boolean;
}
