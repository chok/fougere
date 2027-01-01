import { Present } from '@fougere/core';
import type Line from '../entities/Line.js';

export abstract class Priced<Row extends { id: string }> extends Present<Row> {
  best(rows: Row[]): Line[] {
    return rows.map(({ id }) => ({ id: `${id}-1`, quantity: 2, cost: 'secret' }) as Line);
  }
}
