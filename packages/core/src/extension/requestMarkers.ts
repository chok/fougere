import { BootError } from '../BootError.js';
import { FieldSet, type SchemaView } from '@fougere/schema';
import { anchorOf } from '../wire/anchorOf.js';
import type { Marker } from '../wire/Marker.js';

export const create: Marker = { request: (entity) => ({ body: entity! }) };

export const update: Marker = {
  request: (entity) => ({
    body: (entity as SchemaView & { partial(): SchemaView }).partial(),
  }),
};

export const primary: Marker = {
  request(entity) {
    const rows = anchorOf(entity!);
    const named = new FieldSet(rows.getFields()).primary;
    if (named === undefined) {
      throw new BootError({
        code: 'primary-missing',
        subject: rows.name,
        message: `${rows.name} has no primary field, so Primary(${entity!.name}) designates nothing.`,
      });
    }

    return { field: [rows, named], designates: true };
  },
};

export const listOptions: Marker = { request: () => ({ listOptions: true }) };

export const invocationContext: Marker = { value: (context) => context };

export const page: Marker = { answer: (row) => ({ schema: row, cardinality: 'page' }) };
