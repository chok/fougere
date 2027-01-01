/** A row computed from the one it replaces, while no other write reaches that row. */
export type Change<T> = (current: T) => Partial<T> | Promise<Partial<T>>;
