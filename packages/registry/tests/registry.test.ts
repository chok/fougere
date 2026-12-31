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

  it('replaces when told to, and registers a name nothing had', () => {
    const point = new Registry<() => string>('generator');
    point.register('ulid', ulid);
    point.register('ulid', other, { force: true });

    expect(point.resolve('ulid')).toBe(other);

    point.register('cuid', ulid, { force: true });
    expect(point.find('cuid')).toBe(ulid);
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

    expect(() => point.resolve('redis'))
      .toThrow("Unknown source type 'redis'. Known: sqlite. To add one, import the adapter that answers it.");
  });
});

describe('the entries a registry starts with', () => {
  it('follow the rule of those that come after: one answer per name', () => {
    expect(() => new Registry('source', undefined, [['sqlite', 1], ['sqlite', 2]])).toThrow(/registered twice/);
    expect(new Registry('source', undefined, [['sqlite', 1], ['sqlite', 1]]).names).toEqual(['sqlite']);
  });
});

describe('a registry that extends another', () => {
  it('starts with its entries before its own register() can answer', () => {
    class Counted extends Registry<number> {
      readonly #registered: string[] = [];

      override register(name: string, value: number): void {
        this.#registered.push(name);
        super.register(name, value);
      }
    }
    const counted = new Counted('source', undefined, [['a', 1]]);
    counted.register('b', 2);

    expect(counted.names).toEqual(['a', 'b']);
  });
});

describe('a name whose value is undefined', () => {
  it('is taken like another', () => {
    const registry = new Registry<number | undefined>('source', undefined, [['none', undefined]]);
    expect(registry.resolve('none')).toBeUndefined();
    expect(() => registry.register('none', 1)).toThrow(/registered twice/);
  });
});
