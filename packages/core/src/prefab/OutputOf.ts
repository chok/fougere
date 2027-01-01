/** The rows a storage answers once scoped to a view: the view's when it is a class, the storage's own otherwise. */
export type OutputOf<View, Row> = View extends abstract new (
  ...args: never[]
) => infer Seen
  ? Seen
  : Row;
