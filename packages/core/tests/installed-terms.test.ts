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
    InstalledTerms.install([point.term('ulid', other, { force: true })]);
    expect(point.resolve('ulid')).toBe(other);

    InstalledTerms.install([point.term('ulid', other, { force: true })]);
    InstalledTerms.install([]);
    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('replaces one value once: two files of the project are refused', () => {
    const point = new Registry<() => string>('generator', undefined, [['ulid', ulid]]);
    const mine = () => point.term('ulid', () => 'mine', { force: true });

    expect(() => InstalledTerms.install([mine(), mine()])).toThrow(/Two files of this project state the generator 'ulid'/);
    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('leaves what a package had registered itself, a term saying the same included', () => {
    const point = new Registry<() => string>('generator', undefined, [['ulid', ulid], ['uuid', ulid]]);

    expect(() => InstalledTerms.install([point.term('ulid', ulid), point.term('uuid', other)])).toThrow(/registered twice/);
    expect(point.names.sort()).toEqual(['ulid', 'uuid']);

    InstalledTerms.install([point.term('ulid', ulid)])();
    expect(point.find('ulid')).toBe(ulid);
  });

  it('brings back what was there when one term is listed twice', () => {
    const point = new Registry<() => string>('generator', undefined, [['ulid', ulid]]);
    const mine = point.term('ulid', other, { force: true });
    InstalledTerms.install([mine, mine])();

    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('leaves those of a boot that came between, when an earlier one fails', async () => {
    const point = new Registry<() => string>('generator');
    const [a, b, c] = ['a', 'b', 'c'].map((name) => point.term(name, ulid)) as [never, never, never];
    InstalledTerms.install([a]);
    const undoB = InstalledTerms.install([b]);
    const undoC = InstalledTerms.install([c]);

    undoB();
    expect(point.names).toEqual(['c']);
    undoC();
    expect(point.names).toEqual(['b']);
    undoB();
    expect(point.names).toEqual(['a']);
    InstalledTerms.install([]);
  });
});
