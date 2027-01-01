import { ambient as realized } from '#ambient';
import type { SchemaView } from '@fougere/schema';
import type { Ambient } from './boot/ambient-port.js';
import type { Call } from './wire/Call.js';
import type { DoorRequest } from './wire/DoorRequest.js';
import type { Storage } from './storage/Storage.js';

/** The context this runtime realizes — published under its port, since `#ambient` resolves only inside core. */
export const ambient: Ambient = realized;

/** The operation the code runs inside — `blog:PostHandler.publish` — what a log line says it was written during. */
export const operation = ambient.slot<string>('operation');

/** The request at a door every call it makes answers within. */
export const request = ambient.slot<DoorRequest>('request');

/** The call the code runs inside, the one a line, a statement or another call is made for. */
export const call = ambient.slot<Call>('call');

/** Where an entity's rows are reached for as long as something runs: bound to a transaction, or to a lock. */
export interface BoundRows {
  rowsOf(entity: string, schema: SchemaView): Storage | undefined;
  /** The `Transaction` it is, absent under a lock. */
  transaction?: { key: string; lists: ReadonlySet<string> };
}

const bound = ambient.slot<BoundRows & { isOver?: boolean }>('rows');

const handing = ambient.slot<BoundRows>('handing');

/** What rows are bound to now; work left running once it is over reaches them on its own again. */
export const binding = {
  current(): BoundRows | undefined {
    const open = bound.current();

    return open?.isOver ? undefined : open;
  },

  async within<R>(rows: BoundRows, fn: () => Promise<R>): Promise<R> {
    const known = new Map<SchemaView, Storage | undefined>();
    const rowsOf = (entity: string, schema: SchemaView) => {
      if (!known.has(schema)) known.set(schema, rows.rowsOf(entity, schema));

      return known.get(schema);
    };
    const open: BoundRows & { isOver?: boolean } = { ...rows, rowsOf };
    try {
      return await bound.within(open, fn);
    } finally {
      open.isOver = true;
    }
  },

  /** Runs one write of what `run()` handed. */
  handing: <R>(fn: () => Promise<R>): Promise<R> => {
    const open = bound.current();

    return open ? handing.within(open, fn) : fn();
  },

  /** Whether a write of this entity goes through what the `Transaction` running now handed. */
  isHanded(entity: string): boolean {
    const open = bound.current();

    return (
      open?.transaction !== undefined &&
      handing.current() === open &&
      open.transaction.lists.has(entity)
    );
  },
};

/** Refuses, inside a `Transaction`, what it could not take back. */
export function refuseInTransaction(
  what: string,
  instead = 'Do it after run() returns.',
): void {
  const transaction = binding.current()?.transaction;
  if (transaction)
    throw new Error(
      `${what} inside ${transaction.key}, which could not take it back. ${instead}`,
    );
}
