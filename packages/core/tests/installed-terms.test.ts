import { describe, expect, it } from 'vitest';
import { Registry } from '@fougere/registry';
import { InstalledTerms } from '../src/index.js';

const ulid = () => 'u';
const other = () => 'o';

describe('the terms of a project', () => {
  it('installs the terms of a project together, in place of those it had', () => {
    const point = new Registry<() => string>('generator', undefined, [['uuid', ulid]]);
    InstalledTerms.install([point.term('ulid', ulid), point.term('cuid', ulid)]);
    const undo = InstalledTerms.install([point.term('ulid', other)]);

    expect(point.resolve('ulid')).toBe(other);
    expect(point.names).toEqual(['uuid', 'ulid']);

    undo();
    expect(point.resolve('ulid')).toBe(ulid);
    expect(point.names).toEqual(['uuid', 'ulid', 'cuid']);
  });

  it('installs none when one is refused: a name a package has, or one stated twice', () => {
    const point = new Registry<() => string>('generator', undefined, [['uuid', ulid]]);
    InstalledTerms.install([point.term('ulid', ulid)]);

    expect(() => InstalledTerms.install([point.term('cuid', other), point.term('uuid', other)])).toThrow(/The generator 'uuid' is registered twice/);
    expect(() => InstalledTerms.install([point.term('cuid', ulid), point.term('cuid', other)])).toThrow(/Two files of this project state the generator 'cuid'/);
    expect(point.names).toEqual(['uuid', 'ulid']);
  });

  it('may replace a value of Fougere, which comes back once the term is gone', () => {
    const point = new Registry<() => string>('generator', undefined, [['ulid', ulid]]);
    InstalledTerms.install([point.term('ulid', other, { replace: true })]);
    expect(point.resolve('ulid')).toBe(other);

    InstalledTerms.install([point.term('ulid', other, { replace: true })]);
    InstalledTerms.install([]);
    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('replaces one value once: two files of the project are refused', () => {
    const point = new Registry<() => string>('generator', undefined, [['ulid', ulid]]);
    const mine = () => point.term('ulid', () => 'mine', { replace: true });

    expect(() => InstalledTerms.install([mine(), mine()])).toThrow(/Two files of this project state the generator 'ulid'/);
    expect(point.resolve('ulid')).toBe(ulid);
  });
});
