import { BadRequestError, FougereError } from '@fougere/error';
import {
  dotted,
  FieldSet,
  FieldValueValidator,
  InputRefusal,
  InputValidator,
  type Fields,
  type Verdict,
} from '@fougere/schema';
import { Criterion } from '../storage/Criterion.js';
import { ListOptionsCheck } from '../storage/ListOptionsCheck.js';
import { StorageWrite } from '../storage/StorageWrite.js';
import type { GuardReport } from './GuardReport.js';

type Listing = { list?(...args: unknown[]): unknown };

/** Judges storage writes and list options without narrowing the storage interface. */
export class StorageGuard {
  /** What states a change; every other write states the whole row, as a SQL engine asks even of an upsert. */
  private static readonly CHANGING: ReadonlySet<string> = new Set([
    'update',
    'updateByKeys',
  ]);

  private readonly alreadyWarned = new Set<string>();

  constructor(
    private readonly fields: Fields,
    private readonly entity: string,
    private readonly report: GuardReport = {},
  ) {}

  guard<T extends object>(storage: T): T {
    if (!StorageWrite.isWritable(storage)) return storage;

    const guarded = StorageWrite.around(storage, (write) =>
      write.reading((row, index) => this.validated(row, write.gesture, index)).land(),
    );
    this.guardList(guarded, storage);

    return guarded;
  }

  private guardList(guarded: Listing, storage: Listing): void {
    const { list } = storage;
    if (typeof list !== 'function') return;

    const validation = this;
    const check = new ListOptionsCheck(this.entity, Object.keys(this.fields));
    guarded.list = async function (...args: unknown[]) {
      const options = args[0] as { where?: Record<string, unknown> } | undefined;
      check.judge(options);
      if (options?.where)
        args[0] = { ...options, where: validation.criteria(options.where) };

      return list.apply(this, args);
    };
  }

  private rowAt(row: unknown, index: number): string {
    const primary = new FieldSet(this.fields).primary;
    const key =
      primary === undefined ? undefined : (row as Record<string, unknown>)[primary];

    return key === undefined
      ? `row ${index} of this page`
      : `row ${primary} ${JSON.stringify(key)}`;
  }

  private criteria(where: Record<string, unknown>): Record<string, unknown> {
    const errors: string[] = [];
    const parsed: Record<string, unknown> = {};

    for (const [key, asked] of Object.entries(where)) {
      const read = this.criterion(key, asked);
      if ('message' in read) errors.push(`${key}: ${read.message}`);
      else {
        parsed[key] = read.value;
        this.beyondTheView(key);
      }
    }

    if (errors.length > 0) {
      throw new BadRequestError(
        `Invalid filter on ${this.entity}: ${errors.join(', ')}`,
        { details: { errors } },
      );
    }

    return parsed;
  }

  private criterion(key: string, asked: unknown): Verdict {
    const field = this.fields[key];
    if (!field) return { message: InputRefusal.unknownField };

    const criterion = Criterion.in(field, asked);
    if (criterion) {
      const unknown = criterion.unknownNames;

      return unknown.length
        ? {
            message: `unknown comparison ${unknown.join(', ')} — one of ${Criterion.COMPARISONS.join(', ')}`,
          }
        : { value: criterion.comparison };
    }

    const values = Array.isArray(asked) ? asked : [asked];
    const each = values.map((value) => this.value(field, value));
    const refused = each.find((one) => 'message' in one);
    if (refused) return refused;

    return {
      value: Array.isArray(asked)
        ? each.map(StorageGuard.valueIn)
        : StorageGuard.valueIn(each[0]!),
    };
  }

  private static valueIn(this: void, verdict: Verdict): unknown {
    return 'value' in verdict ? verdict.value : undefined;
  }

  private beyondTheView(field: string): void {
    const view = this.report.view;
    if (!view || view[field] || this.alreadyWarned.has(field)) return;
    this.alreadyWarned.add(field);
    this.report.outOfView?.(
      `${this.entity}.list() filtered on '${field}', which this facade does not hand back — ` +
        'a filter on a hidden field answers questions about it one call at a time.',
    );
  }

  private value(field: Fields[string], asked: unknown): Verdict {
    if (asked === null || asked === undefined) return { value: asked };

    return new FieldValueValidator(field).parse(asked);
  }

  private validated<T>(value: T, operation: string, index?: number): T {
    if (typeof value !== 'object' || value === null) return value;

    const result = new InputValidator(this.fields, {
      byServer: true,
      patch: StorageGuard.CHANGING.has(operation),
    }).validate(value);
    if (result.success) return result.data as T;

    const where = index === undefined ? '' : `${this.rowAt(value, index)} — `;
    const errors = result.errors.map(
      ({ path, message }) => `${where}${dotted(path)}: ${message}`,
    );
    throw new FougereError(
      `${this.entity}.${operation} was given an invalid row: ${errors.join(', ')}`,
      { details: { errors } },
    );
  }
}
