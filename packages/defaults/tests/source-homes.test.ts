/** Which source holds what no other lists. */
import { describe, expect, it } from 'vitest';
import { createMemorySource } from '@fougere/adapter-memory';
import { SourceHomes } from '../src/storage/SourceHomes.js';

const source = createMemorySource();

describe('the source of the rows nobody lists', () => {
  it('is not the one that lists only values, beside another', () => {
    expect(
      new SourceHomes({ config: { source, values: ['Meili'] }, main: { source } })
        .fallback,
    ).toBe('main');
  });

  it('is the one there is, though it holds values too', () => {
    expect(new SourceHomes({ main: { source, values: ['Meili'] } }).fallback).toBe(
      'main',
    );
  });

  it('is refused when two could be it', () => {
    expect(
      () =>
        new SourceHomes({
          main: { source },
          other: { source },
          config: { source, values: ['Meili'] },
        }),
    ).toThrow(/'main' and 'other' list no rows/);
  });
});
