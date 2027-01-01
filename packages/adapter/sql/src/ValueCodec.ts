import type { ShapeType } from '@fougere/schema';

type Conversion = (value: unknown) => unknown;

/** A value on both sides of a driver: as an entity declares it, and as the driver binds and returns it. */
export class ValueCodec {
  /** What goes through as it is. */
  private static readonly IDENTITY = new ValueCodec(
    (value) => value,
    (value) => value,
  );

  private static readonly NUMERIC = new ValueCodec(
    (value) => (typeof value === 'bigint' ? ValueCodec.numberOf(value) : value),
    ValueCodec.readNumber,
  );

  private static readonly JSON = new ValueCodec(
    (value) => (typeof value === 'string' ? value : JSON.stringify(value)),
    (value) => (typeof value === 'string' ? JSON.parse(value) : value),
  );

  private static readonly BY_TYPE: Record<ShapeType, ValueCodec> = {
    boolean: new ValueCodec((value) => (value ? 1 : 0), Boolean),
    integer: ValueCodec.NUMERIC,
    number: ValueCodec.NUMERIC,
    date: new ValueCodec(
      (value) => (value instanceof Date ? value.toISOString() : value),
      (value) => (typeof value === 'string' ? new Date(value) : value),
    ),
    object: ValueCodec.JSON,
    array: ValueCodec.JSON,
    text: ValueCodec.IDENTITY,
    choice: ValueCodec.IDENTITY,
  };

  private constructor(
    private readonly toDriver: Conversion,
    private readonly fromDriver: Conversion,
  ) {}

  static forType(type?: ShapeType): ValueCodec {
    return type ? ValueCodec.BY_TYPE[type] : ValueCodec.IDENTITY;
  }

  /** The codec of each field whose value a driver does not take as it is. */
  static byField(
    columns: readonly { field: string; type?: ShapeType }[],
  ): Map<string, ValueCodec> {
    return new Map(
      columns
        .map(({ field, type }) => [field, ValueCodec.forType(type)] as const)
        .filter(([, codec]) => codec !== ValueCodec.IDENTITY),
    );
  }

  /** Entity value → what the driver can bind. */
  write(value: unknown): unknown {
    return value === null || value === undefined ? value : this.toDriver(value);
  }

  /** What the driver returned → the value the entity declares. */
  read(value: unknown): unknown {
    return value === null || value === undefined ? value : this.fromDriver(value);
  }

  private static readNumber(this: void, value: unknown): unknown {
    if (typeof value === 'bigint') return ValueCodec.numberOf(value);
    if (typeof value !== 'string') return value;

    return /^-?\d+$/.test(value) ? ValueCodec.numberOf(BigInt(value)) : Number(value);
  }

  private static numberOf(value: bigint): number {
    const number = Number(value);
    if (Number.isSafeInteger(number)) return number;

    throw new Error(
      `${value} is too large for a JavaScript number. Declare the field as \`text()\` to keep it exact.`,
    );
  }
}
