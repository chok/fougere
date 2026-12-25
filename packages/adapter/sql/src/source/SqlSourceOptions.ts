export interface SqlSourceOptions {
  /** What an entity's table is called. Ex: better-auth writes `session`, not `sessions`. */
  tableName?: (entity: string) => string;
  /** False on an engine that opens no transaction, D1 for one. */
  transacts?: boolean;
  /** What to call this source when a query is reported. */
  name?: string;
}
