import { Role, lowerFirst, type SchemaView } from '@fougere/schema';
import type { Storage } from '../storage/Storage.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';
import { Page } from '../wire/Page.js';
import { SeedKey } from './SeedKey.js';

type Row = Record<string, unknown>;

/** The rows of one seed, on their way to where its entity lives. */
export class SeedRows {
  constructor(
    private readonly entity: string,
    private readonly storage: Storage,
    private readonly schema: SchemaView | undefined,
  ) {}

  /** How many rows are already there, none of them ours to touch. */
  async existing(): Promise<number> {
    return Page.of(await this.storage.list()).items.length;
  }

  /** Writes them whole, and answers false when another process wrote them first. */
  async plant(data: readonly Row[]): Promise<boolean> {
    const key = new SeedKey(this.entity, this.schema);
    const rows = data.map((row, index) => key.on(row, index + 1));
    const batches = this.namesItself() ? rows.map((row) => [row]) : [rows];
    for (const [index, batch] of batches.filter((each) => each.length > 0).entries()) {
      try {
        await this.storage.createAll(batch);
      } catch (cause) {
        if (index === 0 && this.isConflict(cause) && await this.existing() > 0) return false;
        throw this.failed(batch, cause);
      }
    }

    return true;
  }

  /** A row naming a row of its own entity is written after it, never with it. */
  private namesItself(): boolean {
    return Object.values(this.schema?.getFields() ?? {}).some((field) => {
      const role = Role.of(field);

      return role.isReference() && lowerFirst(role.target?.name ?? '') === lowerFirst(this.entity);
    });
  }

  private isConflict(cause: unknown): boolean {
    return cause instanceof FougereError && cause.code === ErrorCode.CONFLICT;
  }

  private failed(batch: readonly Row[], cause: unknown): Error {
    const row = batch.length === 1 ? ` on ${JSON.stringify(batch[0])}` : '';

    return new Error(`Seed '${this.entity}' failed${row}: ${(cause as Error)?.message ?? cause}`, { cause });
  }
}
