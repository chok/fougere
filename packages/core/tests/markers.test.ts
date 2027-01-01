/**
 * A type of a signature means one thing, written once: its marker. A `fronds.ts` written by hand
 * states the type as a value, `Create(Post)`, and a package adds its own without core knowing it.
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  Create,
  entity,
  primary,
  Primary,
  text,
  Update,
  type TypeNode,
} from '@fougere/schema';
import {
  createApp,
  createAppRunner,
  Event,
  frond,
  InvocationContext,
  Invocation,
  ListOptions,
  Markers,
  Page,
  State,
  type DeclaredOperation,
} from '../src/index.js';
import { WrittenOperation } from '../src/frond/WrittenOperation.js';
import { memory } from './memory.js';

const contractOf = (...args: ConstructorParameters<typeof WrittenOperation>) =>
  new WrittenOperation(...args).contract();

class Post extends entity({ id: primary(), title: text({ min: 1 }) }) {}
class PostCard extends Post.pick('id', 'title') {}

const boundBy = (type: DeclaredOperation['params'][string]) => {
  const contract = contractOf('op', { params: { it: type } });

  return { source: contract.binding![0]!.source, input: contract.input };
};

describe('a type written as a value', () => {
  it('reads a body: whole to create, partial to change', () => {
    expect(boundBy(Create(Post))).toEqual({ source: { kind: 'input' }, input: Post });
    expect(boundBy(Update(Post)).input!.getOpts().patch).toBe(true);
  });

  it('designates a row of the entity, a view included', () => {
    const designated = {
      kind: 'param',
      name: 'it',
      shape: { type: 'string' },
      field: { entity: 'Post', name: 'id' },
      identifies: 'Post',
    };

    expect(boundBy(Primary(Post)).source).toEqual(designated);
    expect(boundBy(Primary(PostCard)).source).toEqual(designated);
  });

  it('is given what no request carries, or what an announcement does', () => {
    expect(boundBy(ListOptions).source).toEqual({ kind: 'query' });
    expect(boundBy(State).source).toEqual({ kind: 'value', type: 'State' });
    expect(boundBy(InvocationContext).source).toEqual({
      kind: 'value',
      type: 'InvocationContext',
    });
    expect(boundBy(Event(Post)).source).toEqual({ kind: 'event', eventName: 'post' });
  });

  it('answers one, several, a page or maybe none', () => {
    const answered = (output: DeclaredOperation['output']) =>
      contractOf('op', { params: {}, output }).cardinality;

    expect(
      [
        Post,
        [Post] as const,
        Page(Post),
        { type: Post, optional: true as const },
        'boolean' as const,
        undefined,
      ].map(answered),
    ).toEqual(['one', 'many', 'page', 'maybe', 'none', 'none']);
  });

  it('refuses two bodies, a type nothing marks, and an answer that is none', () => {
    expect(() =>
      contractOf('op', { params: { a: Create(Post), b: Update(Post) } }),
    ).toThrow(/op takes 2 request bodies/);
    expect(() => contractOf('op', { params: { a: { of: 'Nope', args: [] } } })).toThrow(
      /Unknown marker 'Nope'/,
    );
    expect(() => contractOf('op', { params: {}, output: Create(Post) })).toThrow(
      /Create is no answer/,
    );
  });
});

describe('a marker a package brings', () => {
  const Locale: TypeNode = { of: 'Locale', args: [] };
  class GreetHandler {
    async greet(locale: string) {
      return locale === 'fr' ? 'Bonjour' : 'Hello';
    }
  }

  afterEach(() => Markers.register('Locale', {}, { force: true }));

  it('gives its value to the operation asking for it', async () => {
    Markers.register('Locale', { value: ({ state }) => state.locale ?? 'en' });
    await using app = await createApp({
      storageFactory: memory,
      fronds: [
        frond('desk', {
          handlers: [
            {
              ctor: GreetHandler,
              operations: { greet: { params: { locale: Locale }, output: 'string' } },
            },
          ],
        }),
      ],
    });
    const run = createAppRunner(app);

    await expect(run({ address: 'greet', op: 'greet' }, Invocation.from())).resolves.toBe(
      'Hello',
    );
  });
});
