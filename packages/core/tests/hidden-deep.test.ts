import { describe, expect, it } from 'vitest';
import {
  entity,
  json,
  list,
  primary,
  text,
  writeOnly,
  type SchemaView,
} from '@fougere/schema';
import { createApp, createLocalRunner, frond, Invocation } from '../src/index.js';
import { memory } from './memory.js';

class Box extends entity({ id: primary(), code: writeOnly(text()) }) {}
class Shelf extends entity({ id: primary(), box: json(Box) }) {}
class Wall extends entity({ id: primary(), shelves: list(json(Shelf)) }) {}

const box = { id: 'b', code: 'secret' };

describe('an operation that says nothing of its answer', () => {
  it.each<[string, SchemaView, object]>([
    ['one level down', Shelf, { id: 's', box }],
    ['two levels down, in a list', Wall, { id: 'w', shelves: [{ id: 's', box }] }],
  ])('lets no hidden field out, %s', async (_where, kept, row) => {
    class ShelfHandler {
      find() {
        return row;
      }
    }
    await using app = await createApp({
      storageFactory: memory,
      migrates: true,
      fronds: [
        frond('shop', {
          entities: [kept],
          handlers: [{ ctor: ShelfHandler, operations: { find: { params: {} } } }],
        }),
      ],
    } as never);
    const said = await createLocalRunner(app)(
      { address: 'shelf', op: 'find' },
      Invocation.empty,
    ).catch((refusal: Error) => refusal.message);

    expect(JSON.stringify(said)).not.toContain('secret');
  });

  it('is refused when nothing tells what it answers', async () => {
    class AnyHandler {
      find() {
        return { shelf: { id: 's', box } };
      }
    }
    await using app = await createApp({
      storageFactory: memory,
      migrates: true,
      fronds: [
        frond('shop', {
          entities: [Shelf],
          handlers: [{ ctor: AnyHandler, operations: { find: { params: {} } } }],
        }),
      ],
    } as never);

    await expect(
      createLocalRunner(app)({ address: 'any', op: 'find' }, Invocation.empty),
    ).rejects.toThrow('states no output');
  });
});
