/**
 * A class with no constructor asks for what its base's constructor asks for, as TypeScript resolves it
 * through every base in between — `Repository<Book>` asks for `Storage<Book>`, an aggregate for one per entity.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { join } from 'node:path';
import type { FrondDescriptor } from '@fougere/core/descriptor';
import { scanProject } from '../src/index.js';

const root = join(import.meta.dirname, 'fixtures-inherited-storage');

describe('the storage a repository inherits', () => {
  let shelf: FrondDescriptor;
  const askedBy = (name: string) => {
    const { deps, extends: extended } = shelf.providers.find(
      (provider) => provider.name === name,
    )!;

    return { deps, extends: extended?.map((one) => one.name) };
  };

  beforeAll(async () => {
    shelf = (await scanProject(root)).fronds.find((frond) => frond.name === 'shelf')!;
  }, 30_000);

  it('is read through a repository that names its queries', () => {
    expect(shelf.handlers[0]).toMatchObject({ deps: ['Storage<Book>'] });
    expect(shelf.handlers[0]!.extends?.map((one) => one.name)).toEqual([
      'Repository',
      'Book',
    ]);
    expect(shelf.handlers[0]!.operations.has('titled')).toBe(true);
  });

  it('is read through a generic base in between', () => {
    expect(askedBy('BookMirror')).toEqual({
      extends: ['Repository', 'Book'],
      deps: ['Storage<Book>'],
    });
  });

  it('is one per entity of an aggregate, in the order it names them', () => {
    expect(askedBy('LoanRepository')).toEqual({
      extends: ['Repository', 'Reader', 'Loan'],
      deps: ['Storage<Reader>', 'Storage<Loan>'],
    });
  });

  it('is told apart from a storage asked for beside it', () => {
    expect(askedBy('ReaderRepository')).toEqual({
      extends: ['Repository', 'Reader'],
      deps: ['Storage<Reader>', 'Storage<Loan>'],
    });
  });

  it("is the anchor's when the entity is a view", () => {
    expect(askedBy('BookCards')).toEqual({
      extends: ['Repository', 'BookCard'],
      deps: ['Storage<Book>'],
    });
  });
});
