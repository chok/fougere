import { ErrorCode } from '../../wire/ErrorCode.js';
import { FougereError } from '../../wire/FougereError.js';
import { preserveArrayProperties } from '../../dispatch/ArrayResult.js';
import type { PresenterArgs } from './PresenterArgs.js';
import type { OperationContract } from '../../wire/OperationContract.js';
import { asPage } from '../../wire/Page.js';

/** Adds a presenter's computed fields to an answer, before its view projects it. */
export class PresenterExecutor {
  constructor(
    private readonly presenter: Record<string, unknown> | undefined,
    private readonly fieldNames: readonly string[] | undefined,
  ) {}

  async present(result: unknown, args: PresenterArgs = {}, contract?: OperationContract): Promise<unknown> {
    if (!this.presenter || !this.fieldNames?.length || result === null || typeof result !== 'object') {
      return result;
    }

    const page = asPage(result, contract?.output?.getFields() ?? {}, contract?.cardinality);
    if (page) return { ...page, items: await this.present(page.items, args) };

    const rows = Array.isArray(result) ? result : [result];
    const values = new Map<string, unknown[]>();
    for (const name of this.fieldNames) {
      if (rows.every((row) => carries(row, name))) continue;
      const answer = await this.computed(name, rows, args[name] ?? []);
      if (answer) values.set(name, answer);
    }

    const enriched = rows.map((item, index) => {
      if (item === null || typeof item !== 'object') return item;

      const output = { ...(item as Record<string, unknown>) };
      for (const [name, answered] of values) if (!carries(item, name)) output[name] = answered[index];

      return output;
    });

    return Array.isArray(result) ? preserveArrayProperties(result, enriched) : enriched[0];
  }

  private async computed(name: string, rows: unknown[], args: unknown[]): Promise<unknown[] | undefined> {
    const field = this.presenter?.[name];
    if (typeof field !== 'function') return undefined;

    try {
      const answer = await field.call(this.presenter, rows, ...args);
      if (!Array.isArray(answer) || answer.length !== rows.length) {
        const actual = Array.isArray(answer) ? answer.length : typeof answer;
        throw new Error(`expected ${rows.length} value(s) for ${rows.length} row(s), got ${actual}`);
      }

      return answer;
    } catch (cause) {
      throw new FougereError({
        code: ErrorCode.INTERNAL_ERROR,
        message: `Computed field '${name}' failed: ${(cause as Error)?.message ?? cause}`,
        cause,
      });
    }
  }
}

const carries = (row: unknown, name: string): boolean =>
  row !== null && typeof row === 'object' && (row as Record<string, unknown>)[name] !== undefined;
