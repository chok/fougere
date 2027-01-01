/** What a line carries beside its message, as data another place can hold: an error keeps its words, and nothing is refused. */
export class LineData {
  private readonly above: object[] = [];

  /** An object, since a line holds a list of them. */
  static fromValue(value: unknown): object {
    const data = new LineData().read(value);

    return typeof data === 'object' && data !== null && !Array.isArray(data)
      ? data
      : { value: data };
  }

  /** The value `of` had to put in an object, or what it is given. */
  static valueIn(data: unknown): unknown {
    const isBoxed =
      typeof data === 'object' && data !== null && Object.keys(data).join() === 'value';

    return isBoxed ? (data as { value: unknown }).value : data;
  }

  /** An argument of a line, as text. */
  static text(this: void, argument: unknown): string {
    const value = LineData.valueIn(argument);
    if (typeof value === 'string') return value;
    if (LineData.isError(value)) return `${value.name}: ${value.message}`;
    try {
      return JSON.stringify(value) ?? String(value);
    } catch {
      return String(value);
    }
  }

  /** Whether what a line carries is an error, or was one before the line was kept. */
  static isError(value: unknown): value is Error {
    if (value instanceof Error) return true;
    const { name, message, stack } = (value ?? {}) as Partial<Error>;

    return [name, message, stack].every((word) => typeof word === 'string');
  }

  private read(value: unknown): unknown {
    if (
      typeof value === 'bigint' ||
      typeof value === 'symbol' ||
      typeof value === 'function'
    )
      return String(value);
    if (typeof value !== 'object' || value === null || value instanceof Date)
      return value;
    if (this.above.includes(value)) return '[circular]';

    this.above.push(value);
    try {
      return this.readObject(value);
    } finally {
      this.above.pop();
    }
  }

  private readObject(value: object): unknown {
    if (value instanceof Error) return this.readError(value);
    if (Array.isArray(value)) return value.map((item) => this.read(item));
    const { toJSON } = value as { toJSON?: () => unknown };
    if (typeof toJSON === 'function') return this.read(toJSON.call(value));

    return this.fieldsOf(value);
  }

  /** What an error says is on no field an object is read by. */
  private readError(error: Error): object {
    const { name, message, stack, cause } = error;

    return {
      ...this.fieldsOf(error),
      name,
      message,
      ...(stack && { stack }),
      ...(cause !== undefined && { cause: this.read(cause) }),
    };
  }

  private fieldsOf(value: object): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(value).map(([name, field]) => [name, this.read(field)]),
    );
  }
}
