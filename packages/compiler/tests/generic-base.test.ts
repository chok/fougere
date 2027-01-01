/**
 * A handler built on any generic class: its constructor, its methods and the three types read
 * through it — nothing here is named `Crud`.
 */
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { scanProject } from '../src/index.js';

const project = join(import.meta.dirname, 'fixtures-generic-base');

async function book() {
  const { fronds, diagnostics } = await scanProject(project);

  return {
    handler: fronds[0].handlers.find((one) => one.address === 'book')!,
    diagnostics,
  };
}

describe('a handler that extends a generic class', () => {
  it('asks for what the inherited constructor asks for, with the type argument written in', async () => {
    const { handler, diagnostics } = await book();

    expect(handler.deps).toEqual(['Repository<Book>']);
    expect(diagnostics).toEqual([]);
  });

  it('designates a row through Primary, by the field that is the primary', async () => {
    const { handler } = await book();
    const [id] = handler.operations.get('find')!.binding!;

    expect(id?.source).toEqual({
      kind: 'param',
      name: 'id',
      shape: { type: 'string' },
      field: { entity: 'Book', name: 'code' },
      identifies: 'Book',
    });
  });

  it('takes the entity on Create and its patch on Update', async () => {
    const { handler } = await book();
    const Book = (await import('./fixtures-generic-base/fronds/shelf/entities/Book.js'))
      .default;

    expect(handler.operations.get('store')!.input).toBe(Book);
    expect(handler.operations.get('amend')!.input?.getOpts().patch).toBe(true);
  });

  it('reads ListOptions off the query string', async () => {
    const { handler } = await book();
    const [options] = handler.operations.get('list')!.binding!;

    expect(options?.source).toEqual({ kind: 'query' });
  });

  it("reads a view's rows through the view, off the entity it was cut from", async () => {
    const { fronds } = await scanProject(project);
    const card = fronds[0].handlers.find((one) => one.address === 'card')!;
    const { BookCard } =
      await import('./fixtures-generic-base/fronds/shelf/handlers/CardHandler.js');

    expect(card.deps).toEqual(['Repository<Book>']);
    expect(card.outputOverride).toBe(BookCard);

    const [id] = card.operations.get('find')!.binding!;
    expect(id?.source).toEqual({
      kind: 'param',
      name: 'id',
      shape: { type: 'string' },
      field: { entity: 'Book', name: 'code' },
      identifies: 'Book',
    });
  });
});
