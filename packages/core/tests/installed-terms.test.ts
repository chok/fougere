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
    expect(() => InstalledTerms.install([point.term('cuid', ulid), point.term('cuid', other)])).toThrow(/The generator 'cuid' is registered twice/);
    expect(point.names).toEqual(['uuid', 'ulid']);
  });
});
