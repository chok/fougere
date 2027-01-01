import { describe, it, expect } from 'vitest';
import { Conventions } from '../src/index.js';

/** Every name the scan reads, renamed: `fronds/` is `domains/`, and three directories move. */
const conventions = {
  scope: '@presse',
  fronds: 'domains',
  dirs: { entities: 'models', handlers: 'usecases', services: 'helpers' },
};

describe('Conventions', () => {
  it('answers the convention when nothing is declared', () => {
    expect(new Conventions()).toEqual(Conventions.default);
    expect(new Conventions({})).toEqual(Conventions.default);
  });

  it('keeps the seven other directories when one is renamed', () => {
    const resolved = new Conventions({ dirs: { entities: 'models' } });
    expect(resolved.dirs.entities).toBe('models');
    expect(resolved.dirs.handlers).toBe('handlers');
    expect(resolved.dirs.seeds).toBe('seeds');
    expect(resolved.scope).toBe('@fronds');
  });

  /**
   * The vocabulary is DERIVED, so a renamed directory is watched and compiled under its
   * new name. `FROND_DIRS` was a constant claiming to be "every directory the scan reads"
   * while the scan re-spelled its own literals — one declaration, no reader.
   */
  /** `vocabulary` leads, and the order is load order: an entity may name what it registers. */
  it('derives the frond vocabulary from the names in force', () => {
    expect(new Conventions(conventions).directories).toEqual([
      'vocabulary',
      'models',
      'usecases',
      'helpers',
      'seeds',
      'rules',
      'versions',
      'extensions',
    ]);
  });

  it('reads one directory once when two roles name the same one', () => {
    expect(
      new Conventions({ dirs: { services: 'code', handlers: 'code' } }).directories,
    ).toEqual([
      'vocabulary',
      'entities',
      'code',
      'seeds',
      'rules',
      'versions',
      'extensions',
    ]);
  });
});
