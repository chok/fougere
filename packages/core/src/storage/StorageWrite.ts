import type { Change } from './Change.js';

type Row = Record<string, unknown>;
/** One row, several, or what computes one from the row it meets. */
type Stated = Row | readonly Row[] | Change<Row> | undefined;
type Gesture = (...args: unknown[]) => Promise<unknown>;
type Gestures = Record<string, Gesture | undefined>;

/** Where each gesture that writes takes what it writes; a deletion writes nothing. */
const WRITES: Readonly<Record<string, number | undefined>> = {
  create: 0,
  createAll: 0,
  upsert: 0,
  upsertAll: 0,
  update: 1,
  updateByKeys: 1,
  delete: undefined,
};

/** One write on its way to a storage: what it states, and how it lands. */
export class StorageWrite {
  private constructor(
    readonly gesture: string,
    readonly args: readonly unknown[],
    private readonly gestures: Gestures,
  ) {}

  /** The storage, each of its writes handed to `pass` first; a read goes through untouched. */
  static around<T extends object>(
    storage: T,
    pass: (write: StorageWrite) => Promise<unknown>,
  ): T {
    const passing = Object.create(storage) as Gestures;
    for (const gesture of Object.keys(WRITES)) {
      const method = (storage as Gestures)[gesture];
      if (typeof method !== 'function') continue;
      passing[gesture] = async function (this: unknown, ...args) {
        return pass(new StorageWrite(gesture, args, { [gesture]: method.bind(this) }));
      };
    }

    return passing as T;
  }

  /** Whether an object is a storage at all, rather than one that only reads. */
  static isWritable(storage: object): boolean {
    const { create, update } = storage as Gestures;

    return typeof create === 'function' && typeof update === 'function';
  }

  /** Whether what it writes is computed from the row it meets, so nothing is known before it lands. */
  get isComputed(): boolean {
    return typeof this.writeValues === 'function';
  }

  /** The rows it states, none when they are computed. */
  get rows(): readonly Row[] {
    const { writeValues } = this;
    if (writeValues === undefined || typeof writeValues === 'function') return [];

    return Array.isArray(writeValues) ? writeValues : [writeValues as Row];
  }

  /** The same write, each row read by `read` — a computed one once it is known; `index` is given for a set. */
  reading(read: (row: Row, index?: number) => Row): StorageWrite {
    const { writeValues } = this;
    if (writeValues === undefined) return this;
    if (typeof writeValues === 'function')
      return this.withValues(async (current) => read(await writeValues(current)));

    return this.withValues(
      Array.isArray(writeValues)
        ? writeValues.map((row, index) => read(row, index))
        : read(writeValues as Row),
    );
  }

  /** The same write, a computed row handed to `check` once it is known. */
  checkingComputed(check: (row: Row) => Promise<void>): StorageWrite {
    const { writeValues } = this;
    if (typeof writeValues !== 'function') return this;

    return this.withValues(async (current) => {
      const row = await writeValues(current);
      await check(row);

      return row;
    });
  }

  land(): Promise<unknown> {
    return this.gestures[this.gesture]!(...this.args);
  }

  private get writeValues(): Stated {
    const position = WRITES[this.gesture];

    return position === undefined ? undefined : (this.args[position] as Stated);
  }

  private withValues(writeValues: Stated): StorageWrite {
    return new StorageWrite(
      this.gesture,
      this.args.with(WRITES[this.gesture]!, writeValues),
      this.gestures,
    );
  }
}
