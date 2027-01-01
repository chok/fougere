/** The rows a check makes, and the test it leaves out rather than fail. */
import { afterAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import { testApp } from '../src/index.js';
import { EntityAddress } from '../src/door/EntityAddress.js';
import { CreatedRows, type Skippable } from '../src/check/CreatedRows.js';
import Badge from './fixtures-checked/fronds/library/entities/Badge.js';
import Chapter from './fixtures-checked/fronds/library/entities/Chapter.js';
import Seat from './fixtures-checked/fronds/library/entities/Seat.js';
import Visit from './fixtures-checked/fronds/library/entities/Visit.js';

const app = await testApp({ root: join(import.meta.dirname, 'fixtures-checked') });
afterAll(() => app.dispose());

const context: Skippable = {
  skip: (note) => {
    throw new Error(`skipped: ${note}`);
  },
};
const rowsOf = (
  entity: typeof Badge | typeof Seat | typeof Visit,
  given?: Record<string, unknown>,
) => new CreatedRows(new EntityAddress(app, entity), { given });

describe('the rows a check makes', () => {
  it('are alike, but for the fields no two rows share', () => {
    const rows = rowsOf(Badge);
    const bodies = Array.from({ length: 50 }, () => rows.body());

    expect(new Set(bodies.map(({ code }) => code)).size).toBe(50);
    expect(new Set(bodies.map(({ series }) => series)).size).toBe(1);
  });

  it('go on from one check of an entity to the next', async () => {
    await rowsOf(Badge).row(context);

    await expect(rowsOf(Badge).row(context)).resolves.toHaveProperty('code');
  });

  it('are named by the key of their entity', async () => {
    const address = new EntityAddress(app, Chapter);
    const row = await new CreatedRows(address).row(context);

    expect(address.keyOf(row)).toBe(row.slug);
  });
});

describe('a test no row can be made for', () => {
  it('is left out when the handler declines, by an error of its own too', async () => {
    await expect(rowsOf(Seat).row(context)).rejects.toThrow(
      'skipped: seat.create declined a generated row (SOLD_OUT): state it with given',
    );
  });

  it('is left out when `given` fixes a field no two rows share', async () => {
    const rows = rowsOf(Badge, { code: 'FERN' });
    await rows.row(context);

    await expect(rows.row(context)).rejects.toThrow(
      'skipped: badge.create declined a generated row (CONFLICT)',
    );
  });

  it('is left out when `create` answers no row', async () => {
    await expect(rowsOf(Visit).row(context)).rejects.toThrow(
      'skipped: visit.create answers no row',
    );
  });
});
