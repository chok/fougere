import { FougereError } from '@fougere/error';
import { ResultRows } from '../../dispatch/ResultRows.js';
import type { OperationContract } from '../../wire/OperationContract.js';

/** Adds a presenter's computed fields to an answer, before its view projects it. */
export class PresenterExecutor {
  constructor(
    private readonly presenter: Record<string, unknown> | undefined,
    private readonly fieldNames: readonly string[] | undefined,
  ) {}

  async present(result: unknown, args: Record<string, unknown[]> = {}, contract?: OperationContract): Promise<unknown> {
    if (!this.presenter || !this.fieldNames?.length || result === null || typeof result !== 'object') {
      return result;
    }

    const answeredRows = ResultRows.fromAnswer(result, contract?.output?.getFields() ?? {}, contract?.cardinality);
    const rows = [...answeredRows.rows];
    const values = new Map<string, unknown[]>();
    for (const name of this.fieldNames) {
      if (rows.every((row) => PresenterExecutor.holds(row, name))) continue;
      const answer = await this.computed(name, rows, args[name] ?? []);
      if (answer) values.set(name, answer);
    }

    const enriched = rows.map((item, index) => {
      if (item === null || typeof item !== 'object') return item;

      const output = { ...(item as Record<string, unknown>) };
      for (const [name, column] of values) if (!PresenterExecutor.holds(item, name)) output[name] = column[index];

      return output;
    });

    return answeredRows.with(enriched);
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
      throw new FougereError(`Computed field '${name}' failed: ${(cause as Error)?.message ?? cause}`, { cause });
    }
  }

  private static holds(row: unknown, name: string): boolean {
    return row !== null && typeof row === 'object' && (row as Record<string, unknown>)[name] !== undefined;
  }
}
