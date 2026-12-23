export interface RelationConfig {
  /** The target type, as `registerType` answers it. */
  type: any;
  /** Whether it answers several rows. */
  list?: boolean;
  /** What reads it. */
  resolve: (parent: any) => any;
}
