import { describe, expect, it } from 'vitest';
import { ListPage } from '../src/storage/ListPage.js';

const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
const whole = (row: Record<string, unknown>) => row;

describe('ListPage', () => {
  it('skips the pages before the one asked for, and none for page 0', () => {
    expect(new ListPage({ limit: 10, page: 3 }, 'id').skippedRows).toBe(20);
    expect(new ListPage({ limit: 10, page: 0 }, 'id').skippedRows).toBe(0);
  });

  it('says that others follow, and the key to ask them after', () => {
    const list = new ListPage({ limit: 2 }, 'id').answer(rows, whole);

    expect([...list]).toEqual([{ id: 'a' }, { id: 'b' }]);
    expect(list).toMatchObject({ hasMore: true, endCursor: 'b' });
  });

  it('answers no cursor for a list sorted by a field, whose last key says nothing of what follows', () => {
    expect(
      new ListPage({ limit: 2, orderBy: 'title' }, 'id').answer(rows, whole).endCursor,
    ).toBeUndefined();
  });
});
