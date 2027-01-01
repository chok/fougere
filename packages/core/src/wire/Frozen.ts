/** Values no one may change once a call carries them, each frozen once however many times it is handed on. */
export class Frozen {
  private static readonly EMPTY: Record<string, unknown> = Object.freeze({});

  private static readonly known = new WeakSet<object>([Frozen.EMPTY]);

  /** Plain objects and lists, at any depth; an instance of a class is left as it is. */
  static value(this: void, value: unknown): unknown {
    if (value === null || typeof value !== 'object' || Frozen.known.has(value))
      return value;
    if (Array.isArray(value)) return Frozen.keep(value.map(Frozen.value));
    const prototype: unknown = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null
      ? Frozen.record(value)
      : value;
  }

  /** What is no plain object is an empty one, and a member left undefined is not there. */
  static record(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return Frozen.EMPTY;
    if (Frozen.known.has(value)) return value as Record<string, unknown>;
    const members = Object.entries(value);
    if (members.length === 0) return Frozen.EMPTY;
    const record: Record<string, unknown> = {};
    for (const [name, member] of members)
      if (member !== undefined) record[name] = Frozen.value(member);

    return Frozen.keep(record);
  }

  private static keep<T extends object>(value: T): T {
    Frozen.known.add(value);

    return Object.freeze(value);
  }
}
