/**
 * The ordering states what no order satisfies.
 *
 * A `ref()` cycle has no order that plants every seed. The ordering used to append its members
 * in declaration order and say nothing, so the caller read a foreign-key error from the driver
 * about a cycle the boot had already found. A nullable back-reference makes a cycle that IS seedable —
 * so this is named, not refused.
 */
import { describe, it, expect } from 'vitest';
import { entity, primary, ref, text, type Entity } from '@fougere/schema';
import { Seeds } from '../src/boot/Seeds.js';
import type { EntityEntry } from '../src/descriptor/EntityEntry.js';
import type { FrondDescriptor } from '../src/descriptor/FrondDescriptor.js';
import type { SeedEntry } from '../src/descriptor/SeedEntry.js';

class Tag extends entity({ id: primary(), label: text() }) {}
class Note extends entity({ id: primary(), body: text(), tag: ref(Tag) }) {}

// A circular relation wants the thunk's return annotated, or the two base expressions
// wait on each other — `schema/demo/06-circular-relations.ts` states the rule.
class Author extends entity({
  id: primary(),
  name: text(),
  latest: ref((): Entity => Post),
}) {}
class Post extends entity({ id: primary(), title: text(), author: ref(Author) }) {}
class Category extends entity({ id: primary(), parent: ref((): Entity => Category) }) {}
class Badge extends entity({ id: primary(), owner: ref(Author) }) {}

const held: Record<string, unknown> = {
  tag: Tag,
  note: Note,
  author: Author,
  post: Post,
  badge: Badge,
  category: Category,
};

function frond(names: string[]): FrondDescriptor {
  const seeds: SeedEntry[] = names.map((name) => ({
    entityName: name,
    data: [],
    filePath: `${name}.seed.ts`,
  }));
  const entities = Object.entries(held).map(([name, entityClass]) => ({
    name,
    entityClass,
    filePath: `${name}.ts`,
  })) as EntityEntry[];

  return {
    name: 'blog',
    source: { path: '/blog' } as FrondDescriptor['source'],
    providers: [],
    handlers: [],
    presenters: [],
    collectors: [],
    entities,
    seeds,
  };
}

const named = (seeds: readonly SeedEntry[]) => seeds.map((seed) => seed.entityName);

describe('the seed ordering', () => {
  it('plants a ref() target before its referrer', () => {
    const { entries, cycles } = Seeds.in([frond(['note', 'tag'])]);

    expect(named(entries)).toEqual(['tag', 'note']);
    expect(cycles).toEqual([]);
  });

  it('waits for nothing an entity does not reference', () => {
    const { entries, cycles } = Seeds.in([frond(['tag'])]);

    expect(named(entries)).toEqual(['tag']);
    expect(cycles).toEqual([]);
  });

  it('does not wait on a target nobody seeds', () => {
    // `note` refs `tag`; with no tag seed, whatever put those rows there already satisfied it.
    const { entries, cycles } = Seeds.in([frond(['note'])]);

    expect(named(entries)).toEqual(['note']);
    expect(cycles).toEqual([]);
  });

  it('names a cycle, and plants its members in the order they are declared', () => {
    const { entries, cycles } = Seeds.in([frond(['author', 'post'])]);

    expect(named(entries)).toEqual(['author', 'post']);
    expect(cycles).toEqual([['post', 'author', 'post']]);
  });

  it('plants what names a member of a cycle after it, and leaves it out of the cycle', () => {
    const { entries, cycles } = Seeds.in([frond(['badge', 'author', 'post'])]);

    expect(named(entries)).toEqual(['author', 'post', 'badge']);
    expect(cycles).toEqual([['post', 'author', 'post']]);
  });

  it('does not take an entity naming itself for a cycle', () => {
    expect(Seeds.in([frond(['category'])]).cycles).toEqual([]);
  });
});
