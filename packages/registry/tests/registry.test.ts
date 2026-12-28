import { describe, it, expect } from 'vitest';
import { Registry, RegistryError } from '../src/index.js';

const ulid = () => 'u';
const other = () => 'o';

describe('Registry', () => {
  it('keeps the one answer a name has', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);

    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('takes the same answer twice without a word', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);

    expect(() => point.register('ulid', ulid)).not.toThrow();
  });

  it('refuses a second answer under a name, naming the point', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);

    expect(() => point.register('ulid', other)).toThrow(RegistryError);
    expect(() => point.register('ulid', other)).toThrow(/The generator 'ulid' is registered twice/);
    expect(point.resolve('ulid')).toBe(ulid);
  });

  it('replaces when told to, and refuses to replace what answers nothing', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);
    point.register('ulid', other, { replace: true });

    expect(point.resolve('ulid')).toBe(other);
    expect(() => point.register('cuid', ulid, { replace: true })).toThrow(/No generator is named 'cuid', so there is nothing to replace/);
  });

  it('forgets a name once removed, which another value may then take', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);
    point.remove('ulid');
    point.register('ulid', other);

    expect(point.resolve('ulid')).toBe(other);
  });

  it('keeps the order answers came in', () => {
    const point = new Registry<number>('source', undefined, [['fact', 1], ['pipe', 2]]);
    point.register('collector', 3);

    expect(point.names).toEqual(['fact', 'pipe', 'collector']);
  });

  it('names what the process answers when a name answers nothing', () => {
    const point = new Registry<number>('source type', 'import the adapter that answers it', [['sqlite', 1]]);

    expect(() => point.resolve('redis', 'sources.cache.type'))
      .toThrow("sources.cache.type: Unknown source type 'redis'. Known: sqlite. To add one, import the adapter that answers it.");
  });

  it('says Fougere may be installed twice when it answers nothing at all', () => {
    const point = new Registry<string>('protocol', 'import the adapter that provides it');

    expect(() => point.resolve('rest'))
      .toThrow("Unknown protocol 'rest'. Known: none. To add one, import the adapter that provides it. If it is already done, Fougere is installed twice: `pnpm why @fougere/registry`");
  });
});
