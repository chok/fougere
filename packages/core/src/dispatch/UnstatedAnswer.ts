import type { Fields } from '@fougere/schema';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';

/**
 * The answer of an operation written by hand that states none: nothing says which of its fields a caller may see.
 * Only the rows of the handler's own entity are known, so any other object is refused.
 */
export class UnstatedAnswer {
  constructor(
    /** `PostHandler.publish`, as the refusal names it. */
    private readonly subject: string,
    /** The fields of the handler's own entity, none when it has no entity. */
    private readonly fields: Fields,
    /** An entity of this app that keeps a field from its callers. */
    private readonly hiding: string,
  ) {}

  judge(answer: unknown): void {
    const items = (answer as { items?: unknown } | null | undefined)?.items;
    const rows = [Array.isArray(items) ? items : answer].flat();

    for (const row of rows) if (this.isObject(row)) this.judgeRow(row as Record<string, unknown>);
  }

  private judgeRow(row: Record<string, unknown>): void {
    if (Object.keys(this.fields).length === 0) this.refuse('an object');

    const undescribed = Object.keys(row).find((key) => !(key in this.fields) && this.isObject(row[key]));
    if (undescribed !== undefined) this.refuse(`an object in \`${undescribed}\``);
  }

  private isObject(value: unknown): boolean {
    return typeof value === 'object' && value !== null && !(value instanceof Date);
  }

  private refuse(what: string): never {
    throw new FougereError({
      code: ErrorCode.INTERNAL_ERROR,
      message: `${this.subject} answered ${what}, and states no output. ${this.hiding} keeps a field from its callers, `
        + 'and nothing here tells whether it is in there. State it in fronds.ts: `output:` an entity, a view of one, or `json()` of either.',
    });
  }
}
