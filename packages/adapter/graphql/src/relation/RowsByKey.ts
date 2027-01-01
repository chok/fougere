type Row = Record<string, unknown>;
type Facade = Record<string, Function>;

interface Batch {
  keys: Set<string>;
  rows: Promise<Map<string, Row[]>>;
}

/**
 * The rows of an entity by the value of one field. What the rows of a page ask for together is one `list`.
 * Ex: fifty posts asking for their author read the authors once.
 */
export class RowsByKey {
  private static readonly KEYS_PER_READ = 1000;
  private static readonly NO_CONTEXT = {};

  private readonly batches = new WeakMap<object, Batch>();

  constructor(
    private readonly facade: Facade,
    private readonly field: string,
  ) {}

  async get(key: string, context: unknown): Promise<Row[]> {
    const scope =
      context !== null && typeof context === 'object' ? context : RowsByKey.NO_CONTEXT;
    const batch = this.batches.get(scope) ?? this.open(scope, context);
    batch.keys.add(key);

    return (await batch.rows).get(key) ?? [];
  }

  /** The state a resolver runs within. */
  static stateIn(context: unknown): Record<string, unknown> {
    return (context as { state?: Record<string, unknown> } | undefined)?.state ?? {};
  }

  private open(scope: object, context: unknown): Batch {
    const keys = new Set<string>();
    const rows = Promise.resolve().then(() => {
      this.batches.delete(scope);

      return this.read([...keys], RowsByKey.stateIn(context));
    });
    const batch = { keys, rows };
    this.batches.set(scope, batch);

    return batch;
  }

  private async read(
    keys: string[],
    state: Record<string, unknown>,
  ): Promise<Map<string, Row[]>> {
    const byKey = new Map<string, Row[]>();
    for (let start = 0; start < keys.length; start += RowsByKey.KEYS_PER_READ) {
      const where = { [this.field]: keys.slice(start, start + RowsByKey.KEYS_PER_READ) };
      const answer = await this.facade.list!({
        params: {},
        query: { where },
        input: undefined,
        state,
      });
      const rows: Row[] = Array.isArray(answer) ? answer : (answer?.items ?? []);
      for (const row of rows) {
        const key = String(row?.[this.field]);
        byKey.set(key, [...(byKey.get(key) ?? []), row]);
      }
    }

    return byKey;
  }
}
