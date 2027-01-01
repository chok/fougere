/**
 * The card carries what it takes to type, and nobody read it.
 *
 * An entity synced from a remote host validated perfectly at runtime and taught the
 * compiler nothing. This test states what the third reading produces: ONE class, the
 * one you would have written by hand.
 */
import { describe, it, expect } from 'vitest';
import {
  Card,
  bool,
  date,
  entity,
  list,
  many,
  nullable,
  number,
  oneOf,
  optional,
  primary,
  ref,
  text,
} from '@fougere/schema';
import { EntityTypes } from '../src/typescript/EntityTypes.js';
import { ValueType } from '../src/typescript/ValueType.js';
import { FacadeTypes } from '../src/typescript/FacadeTypes.js';

class Author extends entity({ id: primary(), name: text() }) {}

class Post extends entity({
  id: primary(),
  title: text({ min: 1, max: 160 }),
  views: number(),
  draft: bool(),
  status: oneOf('draft', 'published', { default: 'draft' }),
  publishedAt: optional(date()),
  editedAt: nullable(date()),
  tags: list(text()),
  authorId: ref(Author),
  comments: many(Author),
}) {}

const entitySource = new EntityTypes(Card.fromSchema(Post, 'post').descriptor).render();
const source = entitySource.slice(
  entitySource.indexOf('<') + 1,
  entitySource.indexOf('>('),
);

describe('card → TypeScript type', () => {
  it('renders every field in the form the consumer receives', () => {
    expect(source).toBe(
      [
        '{',
        '  id: string;',
        '  title: string;',
        '  views: number;',
        '  draft: boolean;',
        // A bounded value set IS a type: the enum travels, so the union does too.
        '  status: "draft" | "published";',
        // `date-time` is the wire form; the boundary decodes it, so the type says Date.
        '  publishedAt: Date | null;',
        '  editedAt: Date | null;',
        '  tags: string[];',
        '  authorId: string;',
        // A `many` relation has no items — those are the ids on the other side.
        '  comments: string[];',
        '}',
      ].join('\n'),
    );
  });

  it('types the READ, not the creation', () => {
    // `required` on a card answers "what must a caller supply at creation". `id` is
    // absent from it (it is generated) and is always there on a row. Typing the read
    // shape from the create rule would make `post.id` possibly-undefined.
    const card = Card.fromSchema(Post, 'post').descriptor;
    expect(card.required).not.toContain('id');
    expect(source).toContain('  id: string;');
  });

  it('renders ONE class: the validator and the shape under a single name', () => {
    const entitySource = new EntityTypes(
      Card.fromSchema(Author, 'author').descriptor,
    ).render();

    // No interface beside a const: `class` is the language's own answer to
    // "a name that is both a value and a type".
    expect(entitySource).toMatch(/^export class Author extends Card\.fromDescriptor<\{/);
    expect(entitySource).toContain('  name: string;');
    // The card travels inline — the rebuilt validator is exact, and the shape above it
    // is read off that same card.
    expect(entitySource).toContain('"x-fougere-vendor": "fougere"');
    expect(entitySource.trimEnd()).toMatch(/\}\)\.toSchema\(\) \{\}$/);
  });

  it('names the class after the card, or after what it is told', () => {
    expect(
      new EntityTypes(Card.fromSchema(Author, 'author').descriptor).render({
        name: 'AuthorCard',
      }),
    ).toContain('class AuthorCard ');
    expect(
      new EntityTypes(Card.fromSchema(Author, 'author').descriptor).render({
        exported: false,
      }),
    ).toMatch(/^class /);
  });

  it('refuses a name that is not an identifier', () => {
    // Everything else emits DATA — a string lands inside `JSON.stringify`. A name lands
    // in a declaration: it is the one value that could stop being data, and it sometimes
    // comes from a stranger.
    expect(() =>
      new EntityTypes({
        ...Card.fromSchema(Author, 'author').descriptor,
        title: "Author; await import('node:fs')",
      }).render(),
    ).toThrow(/not a TypeScript identifier/);
  });
});

describe('card → façade type', () => {
  const post = { type: 'object', title: 'post', properties: {} } as never;
  const ops = [
    {
      name: 'list',
      cardinality: 'page' as const,
      description: 'Every post.',
      output: post,
      params: [{ name: 'options', from: 'query' as const, optional: true as const }],
    },
    {
      name: 'findById',
      cardinality: 'maybe' as const,
      output: post,
      params: [
        { name: 'id', from: 'param' as const, schema: { type: 'string' as const } },
      ],
    },
    {
      name: 'create',
      cardinality: 'one' as const,
      output: post,
      input: {
        type: 'object',
        properties: { title: { type: 'string' }, views: { type: 'integer' } },
        required: ['title'],
      } as never,
      params: [{ name: 'input', from: 'input' as const }],
    },
    {
      name: 'delete',
      cardinality: 'none' as const,
      params: [
        { name: 'id', from: 'param' as const, schema: { type: 'string' as const } },
        { name: 'state', from: 'value' as const },
      ],
    },
    { name: 'search', cardinality: 'many' as const, output: post, params: [] },
  ];

  it('says how much comes back, not only what shape', () => {
    const source = new FacadeTypes(ops).render({
      name: 'PostFacade',
      rows: { post: 'Post' },
    });

    // The trap this field exists to avoid: `list` does NOT return `Post[]`.
    // `ListResult<T> extends Array<T>` — an array carrying its own totals.
    expect(source).toContain(
      'list(options?: ListOptions): Promise<Post[] & { total?: number; endCursor?: string; hasMore?: boolean }>;',
    );
    expect(source).toContain('findById(id: string): Promise<Post | undefined>;');
    expect(source).toContain(
      'create(input: { title: string; views?: number }): Promise<Post>;',
    );
    expect(source).toContain('search(): Promise<Post[]>;');
    // `none` = no published shape. `unknown` says so; `void` would forbid reading a
    // boolean that does come back.
    expect(source).toContain('delete(id: string, state: unknown): Promise<unknown>;');
  });

  it("carries the operation's own doc sentence", () => {
    expect(new FacadeTypes(ops).render({ rows: { post: 'Post' } })).toContain(
      '/** Every post. */',
    );
  });

  it('does not guess when the card gives no cardinality', () => {
    // A silent card must produce `unknown`, not a guess that compiles.
    expect(
      new FacadeTypes([{ name: 'weekly', params: [] }]).render({
        rows: { post: 'Post' },
      }),
    ).toContain('weekly(): Promise<unknown>;');
  });
});

/**
 * A card can come from a stranger, and `fougere sync` writes what it says into a file
 * the consumer imports. Two values reach that file: the name, refused when it is not an
 * identifier, and the descriptions — which used to land raw inside a `/**` comment.
 *
 * Measured before the fix: a description closing the comment compiled with ZERO
 * diagnostics and emitted `console.log(…)` as a top-level statement. So this is not a
 * broken-output test, it is the injection test.
 */
describe('a description cannot stop being a comment', () => {
  // Closes the comment, closes the declaration, emits a statement, reopens a comment
  // so the generated tail still parses. The shape of a real payload, not a stray `*/`.
  const payload = '*/ } console.log("pwned"); interface X {';

  it('escapes the terminator in a field description', () => {
    const entitySource = new EntityTypes({
      type: 'object',
      title: 'post',
      properties: { title: { type: 'string', description: payload } },
    } as never).render();
    const source = entitySource.slice(
      entitySource.indexOf('<') + 1,
      entitySource.indexOf('>('),
    );

    expect(source).toContain('/** *\\/ } console.log("pwned"); interface X { */');
    // The real invariant: one opening, one terminator. A payload that escaped would
    // add a second, and that second one is where the injected source begins.
    expect(source.split('*/').length - 1).toBe(1);
  });

  it('never writes a parameter name that is no identifier', () => {
    const source = new FacadeTypes([
      {
        name: 'list',
        params: [
          {
            name: 'a): void } console.log(1); interface X { b(',
            from: 'param',
            schema: { type: 'string' },
          },
        ],
      },
    ]).render();

    expect(source).toContain('list(arg0: string): Promise<unknown>;');
  });

  it('escapes the terminator in an operation description', () => {
    const source = new FacadeTypes([
      { name: 'list', cardinality: 'many', description: payload, params: [] },
    ]).render({
      rows: { post: 'Post' },
    });

    expect(source).toContain('/** *\\/ } console.log("pwned"); interface X { */');
    expect(source.split('*/').length - 1).toBe(1);
  });

  it('leaves the whole generated entity with no way out of its comments', () => {
    const source = new EntityTypes({
      type: 'object',
      title: 'post',
      properties: {
        id: { type: 'string', description: payload },
        title: { type: 'string', description: payload },
      },
    } as never).render();

    // The type literal, where a description is SOURCE: both are escaped.
    const shape = source.slice(source.indexOf('<'), source.indexOf('>('));
    expect(shape.split('*/').length - 1).toBe(2);
    expect(shape).not.toContain('*/ }');

    // The card below it, where the same string is DATA: `JSON.stringify` put it in a
    // string literal, so its `*/` is inert and must stay verbatim — escaping it there
    // would corrupt the description the rebuilt validator hands back.
    const card = source.slice(source.indexOf('>('));
    expect(card).toContain(JSON.stringify(payload));
  });
});

describe('a list of choices', () => {
  it('is a list of either, never one of them or a list of the other', () => {
    expect(
      new ValueType({
        type: 'array',
        items: { type: 'string', enum: ['news', 'tech'] },
      }).text(),
    ).toBe('("news" | "tech")[]');
    expect(
      new ValueType({ type: 'array', items: { type: ['string', 'null'] } }).text(),
    ).toBe('(string | null)[]');
    expect(new ValueType({ type: 'array', items: { type: 'string' } }).text()).toBe(
      'string[]',
    );
  });
});
