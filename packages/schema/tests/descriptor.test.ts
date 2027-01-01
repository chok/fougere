import { describe as group, it, expect } from 'vitest';
import {
  Bundle,
  Card,
  created,
  email,
  entity,
  Field,
  InputValidator,
  json,
  list,
  many,
  number,
  ON_DELETE,
  optional,
  primary,
  readOnly,
  ref,
  Role,
  type SchemaView,
  text,
} from '../src/index.js';
import type { RoleRules } from '../src/axis/role/Role.js';
import type {
  RelationDescriptor,
  RoleDescriptor,
} from '../src/projection/card/RoleDescriptor.js';
import type { Entity } from '../src/entity/Entity.js';
import type { Relation } from '../src/axis/role/Relation.js';

class Author extends entity({ id: primary() }) {}
class Tag extends entity({ id: primary() }) {}

class Post extends entity({
  id: primary(),
  title: text({ min: 1 }),
  views: number({ integer: true, min: 0 }),
  rating: optional(number()),
  createdAt: created(),
  author: ref(Author),
  tags: many(Tag),
}) {}

group('Card.fromSchema — schema to JSON Schema card', () => {
  const card = Card.fromSchema(Post, 'post').descriptor;

  it('is a versioned, vendored JSON Schema object', () => {
    expect(card.type).toBe('object');
    expect(card['x-fougere-version']).toBe(1);
    expect(card['x-fougere-vendor']).toBe('fougere');
    expect(card.title).toBe('post');
  });

  it('names a derivation after the entity it was cut from', () => {
    expect(Card.titleOf(Post.pick('title'))).toBe(Card.titleOf(Post));
  });

  it('maps shape to JSON Schema keywords', () => {
    expect(card.properties.title).toEqual({ type: 'string', minLength: 1 });
    expect(card.properties.views).toEqual({ type: 'integer', minimum: 0 });
  });

  it('folds nullable into a [T, null] type union', () => {
    expect(card.properties.rating!.type).toEqual(['number', 'null']);
  });

  it('emits a date as string + format, with no boundary (it is the derived default)', () => {
    expect(card.properties.createdAt).toEqual({
      type: 'string',
      format: 'date-time',
      'x-fougere': { lifecycle: { create: 'now', update: 'forbidden' } },
    });
  });

  it('carries a relation as a NAME under x-fougere (one and many)', () => {
    expect(card.properties.author).toEqual({
      type: 'string',
      'x-fougere': { role: { relation: { to: 'author', kind: 'one' } } },
    });
    expect(card.properties.tags).toEqual({
      type: 'array',
      'x-fougere': { role: { relation: { to: 'tag', kind: 'many' } } },
    });
  });

  it('lists only caller-supplied fields as required', () => {
    expect(card.required).toEqual(['title', 'views', 'author']);
  });

  it('is pure data — survives a JSON round-trip unchanged (no function leaked)', () => {
    expect(JSON.parse(JSON.stringify(card))).toEqual(card);
  });
});

group('a shape the card wrote whole is read back whole', () => {
  class Boxed extends entity({
    id: primary(),
    at: new Field({
      shape: {
        type: 'object',
        properties: { label: { type: 'string' } },
        additionalProperties: false,
      },
    }) as Field<{ label: string }>,
  }) {}

  it('keeps a keyword the reader used to drop, so what was refused stays refused', () => {
    const wire = JSON.parse(JSON.stringify(Card.fromSchema(Boxed, 'boxed').descriptor));
    const Remote = Card.fromDescriptor(wire).toSchema();

    expect(Remote.getFields().at!.shape).toEqual(Boxed.getFields().at.shape);
    expect(Boxed.validate({ id: 'b1', at: { label: 'x', extra: 1 } }).success).toBe(
      false,
    );
    expect(Remote.validate({ id: 'b1', at: { label: 'x', extra: 1 } }).success).toBe(
      false,
    );
  });
});

group('Card.toSchema — card to working schema', () => {
  const wire = JSON.parse(JSON.stringify(Card.fromSchema(Post, 'post').descriptor));
  const Remote = Card.fromDescriptor(wire).toSchema();

  it('rebuilds live validation (~standard) locally', () => {
    expect(Remote['~standard'].vendor).toBe('fougere');
  });

  it('validates and re-derives the date codec from format (string → Date)', () => {
    const result = new InputValidator(Remote.getFields(), { byServer: true }).validate({
      id: 'p1',
      title: 'Hi',
      views: 3,
      author: 'a1',
      createdAt: '2026-06-01T10:00:00.000Z',
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.createdAt).toBeInstanceOf(Date);
      expect('tags' in result.data).toBe(false); // a many relation is not a caller's to send
    }
  });

  it('enforces the reconstructed shape constraints', () => {
    expect(Remote.validate({ id: 'p1', title: '', views: 3, author: 'a1' }).success).toBe(
      false,
    );
    expect(
      Remote.validate({ id: 'p1', title: 'Hi', views: -1, author: 'a1' }).success,
    ).toBe(false);
  });

  it('keeps the relation kind and a name-bearing stand-in target', () => {
    const author = Remote.getFields().author!;
    expect(author.role?.relation?.kind).toBe('one');
    expect((author.role!.relation!.to() as { name: string }).name).toBe('author');
  });

  it('carries what becomes of a row when its target goes, and refuses a word it does not know', () => {
    class Author extends entity({ id: primary() }) {}
    for (const action of ON_DELETE) {
      class Comment extends entity({
        id: primary(),
        authorId: ref(Author, { onDelete: action }),
      }) {}
      const travelled = JSON.parse(
        JSON.stringify(Card.fromSchema(Comment, 'comment').descriptor),
      );
      expect(travelled.properties.authorId['x-fougere'].role.relation.onDelete).toBe(
        action,
      );
      expect(
        new Role(Card.fromDescriptor(travelled).toSchema().getFields().authorId!).relation
          ?.onDelete,
      ).toBe(action);
    }

    const stated = JSON.parse(JSON.stringify(Card.fromSchema(Post, 'post').descriptor));
    stated.properties.author['x-fougere'].role.relation.onDelete = 'burn it all';
    expect(() => Card.fromDescriptor(stated).toSchema()).toThrow(/onDelete/);
  });

  it('round-trips through a schema and back to a card', () => {
    expect(Card.fromSchema(Remote, 'post').descriptor).toEqual(
      Card.fromSchema(Post, 'post').descriptor,
    );
  });

  it('a value list and a format travel and still validate after reconstruction', () => {
    class Profile extends entity({
      id: primary(),
      mail: email(),
      tags: optional(list(text({ min: 1 }), { max: 3 })),
    }) {}
    const wire = JSON.parse(
      JSON.stringify(Card.fromSchema(Profile, 'profile').descriptor),
    );
    expect(wire.properties.mail).toEqual({ type: 'string', format: 'email' });
    expect(wire.properties.tags.type).toEqual(['array', 'null']); // a value list folds nullable
    expect(wire.properties.tags.items).toEqual({ type: 'string', minLength: 1 });

    const Remote = Card.fromDescriptor(wire).toSchema();
    expect(Card.fromSchema(Remote, 'profile').descriptor).toEqual(
      Card.fromSchema(Profile, 'profile').descriptor,
    );
    expect(Remote.validate({ mail: 'a@b.co', tags: ['x'] }).success).toBe(true);
    expect(Remote.validate({ mail: 'a@b.co', tags: [''] }).success).toBe(false);
    expect(Remote.validate({ mail: 'nope', tags: ['x'] }).success).toBe(false);
    // a bare many() relation round-trips as an array WITHOUT items — the card always wrote
    // `type: 'array'` for it, and now the field it rebuilds says the same thing it did.
    expect(
      Card.fromDescriptor(
        JSON.parse(JSON.stringify(Card.fromSchema(Post, 'post').descriptor)),
      )
        .toSchema()
        .getFields().tags!.shape,
    ).toEqual({ type: 'array' });
  });

  it('an embedded value object (json(Entity)) travels and still validates after reconstruction', () => {
    class Address extends entity({ street: text({ min: 1 }), zip: text() }) {}
    class Customer extends entity({ id: primary(), address: json(Address) }) {}
    const wire = JSON.parse(
      JSON.stringify(Card.fromSchema(Customer, 'customer').descriptor),
    );
    expect(wire.properties.address.properties.street).toEqual({
      type: 'string',
      minLength: 1,
    });
    expect(wire.properties.address.required).toEqual(['street', 'zip']);

    const RemoteCustomer = Card.fromDescriptor(wire).toSchema();
    expect(Card.fromSchema(RemoteCustomer, 'customer').descriptor).toEqual(
      Card.fromSchema(Customer, 'customer').descriptor,
    );
    expect(RemoteCustomer.validate({ address: { street: 's', zip: 'z' } }).success).toBe(
      true,
    );
    expect(RemoteCustomer.validate({ address: { street: 's' } }).success).toBe(false);
  });
});

group('Bundle — self-contained $defs map', () => {
  const bundle = Bundle.fromSchemas({ author: Author, tag: Tag, post: Post }).descriptor;

  it('packs every entity under $defs, keyed by name', () => {
    expect(Object.keys(bundle.$defs).sort()).toEqual(['author', 'post', 'tag']);
    expect(bundle['x-fougere-version']).toBe(1);
    expect(bundle.$defs.post!.properties.author!['x-fougere']?.role?.relation?.to).toBe(
      'author',
    );
  });

  it('survives a JSON round-trip — pure data, no function leaked', () => {
    expect(JSON.parse(JSON.stringify(bundle))).toEqual(bundle);
  });

  it('resolves a relation $ref to the REAL reconstructed target (feeds adapters)', () => {
    const wire = JSON.parse(JSON.stringify(bundle));
    const schemas = Bundle.fromDescriptor(wire).toSchemas();

    const authorTarget = schemas.post!.getFields().author!.role!.relation!.to();
    // Not a {name} stand-in: the actual reconstructed Author, with its fields.
    expect(authorTarget).toBe(schemas.author);
    // `relation.to()` answers an `Entity` — a bare construct signature,
    // by design (role.ts must not depend on the carrier). Reading its fields means
    // saying, here, that the reconstructed target does carry them.
    expect(Object.keys((authorTarget as unknown as SchemaView).getFields())).toEqual([
      'id',
    ]);
  });

  it('a many relation resolves its element target too', () => {
    const schemas = Bundle.fromDescriptor(JSON.parse(JSON.stringify(bundle))).toSchemas();
    expect(schemas.post!.getFields().tags!.role!.relation!.to()).toBe(schemas.tag);
  });

  it('round-trips through schemas and back to a bundle', () => {
    const schemas = Bundle.fromDescriptor(JSON.parse(JSON.stringify(bundle))).toSchemas();
    expect(Bundle.fromSchemas(schemas).descriptor).toEqual(bundle);
  });

  it('handles a circular relation by reference (no infinite nesting)', () => {
    // The thunk defers the value, not the type: inferring `Node` would require `Node`.
    // Annotating it cuts the loop — `ref()` answers `Field<string>` whatever its target.
    class Node extends entity({
      id: primary(),
      parent: optional(ref((): Entity => Node)),
    }) {}
    const set = Bundle.fromDescriptor(
      JSON.parse(JSON.stringify(Bundle.fromSchemas({ node: Node }).descriptor)),
    ).toSchemas();
    expect(set.node!.getFields().parent!.role!.relation!.to()).toBe(set.node);
  });

  it('keeps a name stand-in for a target absent from the set', () => {
    const onlyPost = Bundle.fromDescriptor(
      JSON.parse(JSON.stringify(Bundle.fromSchemas({ post: Post }).descriptor)),
    ).toSchemas();
    // author/tag not in the set → unresolved $ref → name stand-in
    expect(
      (onlyPost.post!.getFields().author!.role!.relation!.to() as { name: string }).name,
    ).toBe('author');
  });
});

/**
 * `required` and the validator answer the same question, and used to disagree.
 *
 * `validateFields` lets a read-only field be absent — it is server-owned, so its
 * absence from client input is never "Required" (the OpenAPI readOnly+required
 * stance). `isRequired` only consulted `lifecycle.create` and `many`, so the card
 * listed it anyway. A consumer that reads the card literally — the whole point of
 * a portable document — then supplies the field and is told `Read-only`.
 */
group('required and the validator answer the same question', () => {
  class Owned extends entity({
    id: primary(),
    title: text({ min: 1 }),
    authorId: readOnly(text()),
  }) {}

  it('leaves a read-only field out of required, like the validator does', () => {
    expect(Owned.validate({ title: 'hello' }).success).toBe(true);
    expect(Card.fromSchema(Owned, 'owned').descriptor.required).toEqual(['title']);
  });
});

/**
 * The card names what it KEEPS from a role, and so do the two functions that write and
 * read it. A member added to `RoleRules` must be decided on, not carried by a subtraction:
 * `describeRole` enumerates its members, so a type saying otherwise would promise a key
 * the card never carries — across a process and a language, where nothing checks back.
 */
group('every member of a role is accounted for on the wire', () => {
  // The wire names groups BY KIND (`unique`), memory holds them in one list (`rules`) —
  // `describeRole` is that projection. The alias is stated here so the check stays total.
  type OnTheWire<K> = K extends 'rules' ? 'unique' : K;
  type Accounted<Live, Wire> =
    Exclude<OnTheWire<keyof Live>, keyof Wire> extends never
      ? true
      : ['this member reaches no card:', Exclude<OnTheWire<keyof Live>, keyof Wire>];

  it('leaves no member of RoleRules or Relation unaccounted for', () => {
    const role: Accounted<RoleRules, RoleDescriptor> = true;
    const relation: Accounted<Relation, RelationDescriptor> = true;
    expect([role, relation]).toEqual([true, true]);
  });
});

group('a view says what it is a view of', () => {
  class Note extends entity({ id: primary(), title: text(), body: text() }) {}

  it('carries the origin and what the cut left', () => {
    const card = Card.fromSchema(Note.pick('id', 'title'));
    expect(card.origin).toEqual({
      from: 'Note',
      nameOf: { id: 'id', title: 'title', body: null },
    });
    expect(card.descriptor['x-fougere-derived']).toEqual(card.origin);
  });

  it('separates two views an identical title used to merge', () => {
    const a = Card.fromSchema(Note.pick('id', 'title')).descriptor;
    const b = Card.fromSchema(Note.pick('id', 'body')).descriptor;
    expect(a.title).toBe(b.title);
    expect(a['x-fougere-derived']).not.toEqual(b['x-fougere-derived']);
  });

  it('survives JSON — a dropped field is null, never erased', () => {
    const card = JSON.parse(
      JSON.stringify(Card.fromSchema(Note.pick('id', 'title')).descriptor),
    );
    expect(card['x-fougere-derived'].nameOf).toEqual({
      id: 'id',
      title: 'title',
      body: null,
    });
  });

  it('says nothing on a declaration that derives from nothing', () => {
    expect(Card.fromSchema(Note).origin).toBeUndefined();
  });
});

group('a card is admitted before it becomes a validator', () => {
  const card = () => ({
    type: 'object' as const,
    properties: { id: { type: 'string' as const } },
    'x-fougere-version': 1 as const,
    'x-fougere-vendor': 'fougere' as const,
  });

  it('reads a well-formed one', () => {
    expect(Card.fromDescriptor(card()).toSchema().getFields()).toHaveProperty('id');
  });

  it('refuses a version it does not speak, and an absent one', () => {
    expect(() =>
      Card.fromDescriptor({ ...card(), 'x-fougere-version': 2 } as never).toSchema(),
    ).toThrow(/speaks 1/);
    expect(() =>
      Card.fromDescriptor({
        ...card(),
        'x-fougere-version': undefined,
      } as never).toSchema(),
    ).toThrow(/speaks 1/);
  });

  it('refuses a schema that is not its fields', () => {
    expect(() =>
      Card.fromDescriptor({ ...card(), properties: undefined } as never).toSchema(),
    ).toThrow(/no `properties` object/);
  });

  it('refuses a relation whose kind is not one of the two', () => {
    const bad = {
      ...card(),
      properties: {
        a: {
          type: 'string' as const,
          'x-fougere': { role: { relation: { to: 'post', kind: 'plusieurs' } } },
        },
      },
    };
    expect(() => Card.fromDescriptor(bad as never).toSchema()).toThrow(
      `Field 'a': role.relation.kind: Unknown value. It takes "one", "many".`,
    );
  });

  it('refuses an onDelete outside the closed list', () => {
    const bad = {
      ...card(),
      properties: {
        a: {
          type: 'string' as const,
          'x-fougere': {
            role: { relation: { to: 'post', kind: 'one', onDelete: 'boom' } },
          },
        },
      },
    };
    expect(() => Card.fromDescriptor(bad as never).toSchema()).toThrow(
      `Field 'a': role.relation.onDelete: Unknown value. It takes "cascade", "restrict", "set null".`,
    );
  });

  it.each([
    [{ unique: 'x' }, `Field 'a': role.unique:`],
    [{ primary: 'yes' }, `Field 'a': role.primary:`],
    [{ relation: { to: 3, kind: 'one' } }, `Field 'a': role.relation.to:`],
    [{ nawak: true }, `Field 'a': role.nawak:`],
  ])('refuses a role the card writes wrong — %j', (role, refusal) => {
    const bad = {
      ...card(),
      properties: { a: { type: 'string' as const, 'x-fougere': { role } } },
    };
    expect(() => Card.fromDescriptor(bad as never).toSchema()).toThrow(refusal);
  });

  it('refuses a property that is not a JSON Schema object', () => {
    expect(() =>
      Card.fromDescriptor({ ...card(), properties: { a: null } } as never).toSchema(),
    ).toThrow(/states `a` as null/);
  });

  // The engine compiles a `pattern` when a row arrives, so an unusable one would surface
  // as a SyntaxError naming neither the card nor the field.
  it('refuses a pattern the engine could not compile, and finds it nested', () => {
    const flat = {
      ...card(),
      properties: { a: { type: 'string' as const, pattern: '(' } },
    };
    expect(() => Card.fromDescriptor(flat as never).toSchema()).toThrow(
      /`pattern: "\("`/,
    );
    const nested = {
      ...card(),
      properties: {
        a: { type: 'array' as const, items: { type: 'string' as const, pattern: '[' } },
      },
    };
    expect(() => Card.fromDescriptor(nested as never).toSchema()).toThrow(
      /Field 'a' states `pattern/,
    );
  });

  it('refuses a lifecycle and a boundary through the validator that already reads them', () => {
    const lifecycle = {
      ...card(),
      properties: {
        a: { type: 'string' as const, 'x-fougere': { lifecycle: { update: 'jamais' } } },
      },
    };
    expect(() => Card.fromDescriptor(lifecycle as never).toSchema()).toThrow(
      /lifecycle\.update/,
    );
    const generate = {
      ...card(),
      properties: {
        a: {
          type: 'string' as const,
          'x-fougere': { lifecycle: { create: { generate: 3 } } },
        },
      },
    };
    expect(() => Card.fromDescriptor(generate as never).toSchema()).toThrow(
      /lifecycle\.create\.generate/,
    );
    const boundary = {
      ...card(),
      properties: {
        a: { type: 'string' as const, 'x-fougere': { boundary: { in: 42 } } },
      },
    };
    expect(() => Card.fromDescriptor(boundary as never).toSchema()).toThrow(
      /boundary\.in/,
    );
  });
});
