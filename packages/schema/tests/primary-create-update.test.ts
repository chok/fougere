import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  created,
  entity,
  oneOf,
  immutable,
  InputValidator,
  number,
  optional,
  primary,
  readOnly,
  ref,
  text,
  unique,
  updated,
  type Create,
  type Insert,
  type Primary,
  type Update,
} from '../src/index.js';

class Author extends entity({ id: primary(), name: text() }) {}

class Link extends entity({
  code: primary({ generate: 'cuid2' }),
  url: unique(text({ format: 'uri' })),
  note: optional(text()),
  views: readOnly(number({ default: 0 })),
  owner: immutable(text()),
  status: text({ default: 'draft' }),
  stage: readOnly(oneOf('draft', 'published', { default: 'draft' })),
  author: ref(Author),
  createdAt: created(),
  updatedAt: updated(),
}) {}

class Page extends entity({ slug: primary(text()), title: text() }) {}

class Article extends entity({
  id: primary(),
  title: text(),
  authorId: readOnly(text()),
}) {}

type Named<T> = Extract<keyof T, string>;
type Required<T> = { [K in Named<T>]-?: object extends Pick<T, K> ? never : K }[Named<T>];
type Optional<T> = Exclude<Named<T>, Required<T>>;

const CREATE_REQUIRED = ['url', 'owner', 'author'] as const;
const CREATE_OPTIONAL = ['note', 'status'] as const;
const UPDATE_ACCEPTED = ['url', 'note', 'status', 'author'] as const;

const SAMPLE: Record<string, unknown> = {
  code: 'c',
  url: 'https://fougere.dev',
  note: 'n',
  views: 1,
  owner: 'o',
  status: 's',
  stage: 'draft',
  author: 'a',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe('Primary, Create and Update are read off the declaration', () => {
  it('Primary is the type of the primary field, whatever its name', () => {
    expectTypeOf<Primary<Link>>().toMatchTypeOf<string>();
    expectTypeOf<string>().toMatchTypeOf<Primary<Link>>();
    expectTypeOf<Primary<Page>>().toMatchTypeOf<string>();
  });

  it('Create requires what the validator requires, and admits what it fills', () => {
    expectTypeOf<Required<Create<Link>>>().toEqualTypeOf<
      (typeof CREATE_REQUIRED)[number]
    >();
    expectTypeOf<Optional<Create<Link>>>().toEqualTypeOf<
      (typeof CREATE_OPTIONAL)[number]
    >();

    const validator = new InputValidator(Link.getFields(), {});
    const required = Object.entries(Link.getFields())
      .filter(([, field]) => validator.requires(field))
      .map(([name]) => name);

    expect(required).toEqual([...CREATE_REQUIRED]);
  });

  it('Create keeps a declared primary, which the caller writes', () => {
    expectTypeOf<Required<Create<Page>>>().toEqualTypeOf<'slug' | 'title'>();
  });

  it('Update admits what the validator admits in a patch', () => {
    expectTypeOf<Optional<Update<Link>>>().toEqualTypeOf<
      (typeof UPDATE_ACCEPTED)[number]
    >();
    expectTypeOf<Required<Update<Link>>>().toEqualTypeOf<never>();

    const validator = new InputValidator(
      Link.partial().getFields(),
      Link.partial().getOpts(),
    );
    const accepted = Object.keys(SAMPLE).filter(
      (key) => validator.validate({ [key]: SAMPLE[key] }).success,
    );

    expect(accepted).toEqual([...UPDATE_ACCEPTED]);
  });

  it('Create names the field only the server writes, when nothing fills it', () => {
    expectTypeOf<
      Create<Article>
    >().toEqualTypeOf<'authorId is written by the server only: write create() yourself'>();
  });

  it('answers a sentence for a type that is not an entity', () => {
    expectTypeOf<
      Create<{ a: string }>
    >().toEqualTypeOf<'this is not an entity or a view of one'>();
    expectTypeOf<
      Update<{ a: string }>
    >().toEqualTypeOf<'this is not an entity or a view of one'>();
    expectTypeOf<
      Insert<{ a: string }>
    >().toEqualTypeOf<'this is not an entity or a view of one'>();
  });

  it('Insert is what the server writes: readOnly fields included, required unless filled', () => {
    expectTypeOf<Required<Insert<Article>>>().toEqualTypeOf<'title' | 'authorId'>();
    expectTypeOf<Optional<Insert<Article>>>().toEqualTypeOf<'id'>();
    expectTypeOf<Required<Insert<Link>>>().toEqualTypeOf<'url' | 'owner' | 'author'>();
  });

  it('updated() states the same lifecycle it always did', () => {
    expect(updated().lifecycle).toEqual({ create: 'now', update: 'now' });
  });
});
