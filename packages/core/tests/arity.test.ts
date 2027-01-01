/**
 * A frond declared by hand states its dependencies itself, and forgetting one used to hand the
 * constructor `undefined` with nothing said — the boot read "1 handlers" and the first call ran
 * wrong. `Function.length` is a floor: a constructor inherited from a prefab reads 0.
 */
import { describe, it, expect } from 'vitest';
import { entity, primary, text } from '@fougere/schema';
import {
  crud,
  Crud,
  createApp,
  Repository,
  frond,
  type FrondDeclaration,
  type Storage,
} from '../src/index.js';
import { memory } from './memory.js';

class Post extends entity({ id: primary(), title: text() }) {}

class Clock {
  now(): string {
    return 'noon';
  }
}

class ClockedHandler extends Repository<Post> {
  constructor(
    storage: Storage<Post>,
    readonly clock: Clock,
  ) {
    super(storage);
  }
}

class DefaultedHandler extends Repository<Post> {
  constructor(
    storage: Storage<Post>,
    readonly clock = new Clock(),
  ) {
    super(storage);
  }
}

const boot = (handlers: FrondDeclaration['handlers']) =>
  createApp({
    fronds: [frond('blog', { entities: [Post], providers: [Clock], handlers })],
    storageFactory: memory,
  });

describe('a constructor asking for more than it is declared', () => {
  it('refuses the boot, naming the class and what was declared', async () => {
    await expect(
      boot([{ ctor: ClockedHandler, deps: ['Storage<Post>'] }]),
    ).rejects.toThrow(
      /\[constructor-arity\] ClockedHandler[\s\S]*takes 2 parameter\(s\), but only 1 is typed \(Storage<Post>\)/,
    );
  });

  it('boots once every parameter is declared', async () => {
    await using app = await boot([
      { ctor: ClockedHandler, deps: ['Storage<Post>', 'Clock'] },
    ]);

    expect(app.fronds.map((one) => one.name)).toContain('blog');
  });

  it('reads an inherited constructor and a defaulted parameter as nothing to ask for', async () => {
    class InheritedHandler extends Crud<Post> {}

    await using inherited = await boot([crud(InheritedHandler, Post)]);
    await using defaulted = await boot([
      { ctor: DefaultedHandler, deps: ['Storage<Post>'] },
    ]);

    expect(inherited.fronds).toHaveLength(1);
    expect(defaulted.fronds).toHaveLength(1);
  });
});
