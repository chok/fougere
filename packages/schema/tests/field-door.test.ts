import { describe, expect, it } from 'vitest';
import {
  created,
  entity,
  Field,
  indexed,
  list,
  many,
  nullable,
  oneOf,
  optional,
  primary,
  ref,
  Role,
  Schema,
  text,
  unique,
  updated,
} from '../src/index.js';
import { FieldDeclarationValidator } from '../src/validator/FieldDeclarationValidator.js';

/**
 * The constructor is the only way to obtain a field, so it is where a field is validated —
 * and where hostile input stops. Both halves are pinned here because both were reachable:
 * `new Field({})` used to be legal from any caller without a compiler, and assigning the
 * axes wholesale used to be a one-line simplification with a prototype hole under it.
 */
describe('the field facade', () => {
  it('refuses what is not a field, and names the key when it was given one', () => {
    expect(() => new Field({} as never)).toThrow(/shape: Every field states a shape/);
    expect(() => new Field({} as never, 'vide')).toThrow(/Field 'vide': shape:/);
    expect(() => entity({ id: primary(), vide: {} as never })).toThrow(
      /Field 'vide': shape:/,
    );
  });

  it('validates every axis against its own vocabulary, and names the one that failed', () => {
    const shape = { type: 'string' } as const;
    const refused: readonly (readonly [object, string])[] = [
      [{ shape, lifecycle: 'nawak' }, 'lifecycle: Expected object, got string.'],
      [
        { shape, lifecycle: { create: 'nawak' } },
        'lifecycle.create: Unknown value. It takes "now", "optional".',
      ],
      [
        { shape, lifecycle: { update: 'nawak' } },
        'lifecycle.update: Unknown value. It takes "now", "forbidden".',
      ],
      [
        { shape, lifecycle: { create: { nawak: 1 } } },
        'lifecycle.create.nawak: Unknown key. It takes "value", "generate".',
      ],
      [
        { shape, lifecycle: { craete: 'now' } },
        'lifecycle.craete: Unknown key. It takes "create", "update".',
      ],
      [{ shape, role: 'nawak' }, 'role: Expected object, got string.'],
      [
        { shape, role: { relation: { kind: 'nawak', to: () => ({}) } } },
        'role.relation.kind: Unknown value. It takes "one", "many".',
      ],
      [{ shape, role: { relation: { kind: 'one' } } }, 'role.relation: "to" is missing'],
      [
        { shape, role: { relation: { kind: 'one', to: 'Post' } } },
        'role.relation.to: Expected a function returning the target entity',
      ],
      [{ shape, role: { unique: 'yes' } }, 'role.unique: Expected boolean, got string.'],
      [
        { shape, boundary: { in: { nawak: 'x' } } },
        'boundary.in.nawak: Unknown key. It takes "decode".',
      ],
    ];
    for (const [init, message] of refused) {
      expect(() => new Field(init as never)).toThrow(message);
    }
  });

  /**
   * `shape` was the one key of a declaration nothing read past its `type`, so `minLenght: 1`
   * passed and travelled, where `lifecycle: { craete: 'now' }` had been refused since `Format`.
   * A shape holds a shape, so the format cites its own `$id` and the refusal says how deep.
   * `description` is judged here too: it is JSON Schema's keyword, so it lives in the shape.
   */
  it('judges the shape itself, down to the shape inside one', () => {
    const refused: readonly (readonly [object, string])[] = [
      [{ shape: 'nawak' }, 'shape: Expected object, got string.'],
      [{ shape: { minLength: 1 } }, 'shape: A field states the type of its shape'],
      [
        { shape: { type: 'nawak' } },
        'shape.type: Unknown value. It takes "string", "number", "integer", "boolean", "array", "object".',
      ],
      [
        { shape: { type: 'string', minLenght: 1 } },
        'shape.minLenght: Unknown key. It takes "$anchor",',
      ],
      [
        { shape: { type: 'string', minLength: 'trois' } },
        'shape.minLength: Expected integer, got string.',
      ],
      [
        { shape: { type: 'string', description: 42 } },
        'shape.description: Expected string, got number.',
      ],
      [
        { shape: { type: 'string', enum: 'draft' } },
        'shape.enum: Expected array, got string.',
      ],
      [
        { shape: { type: 'array', items: { type: 'string', minLenght: 1 } } },
        'shape.items.minLenght: Unknown key. It takes "$anchor",',
      ],
    ];
    for (const [init, message] of refused) {
      expect(() => new Field(init as never)).toThrow(message);
    }
  });

  /**
   * The keywords are the engine's own, read off its type: what it judges is admitted, what it
   * does not know is refused, and the three annotations an axis states as a rule stay out.
   */
  it('admits every keyword the engine judges, and none it does not', () => {
    const admitted: readonly object[] = [
      { type: 'number', exclusiveMinimum: 0, multipleOf: 0.5 },
      { type: 'string', const: 'a' },
      {
        $schema: 'https://json-schema.org/draft/2020-12/schema',
        type: 'string',
        title: 'Title',
      },
      { type: 'string', anyOf: [{ minLength: 1 }, { pattern: '^a' }] },
    ];
    for (const shape of admitted)
      expect(() => new Field({ shape } as never)).not.toThrow();

    const refused: readonly (readonly [object, string])[] = [
      [{ type: 'string', $dynamicRef: '#x' }, 'shape.$dynamicRef: Unknown key'],
      [
        { $schema: 'http://json-schema.org/draft-07/schema#', type: 'string' },
        'shape.$schema: Unknown value. It takes "https://json-schema.org/draft/2020-12/schema"',
      ],
      [{ type: 'string', default: 'x' }, 'shape.default: Unknown key'],
      [{ type: 'string', readOnly: true }, 'shape.readOnly: Unknown key'],
    ];
    for (const [shape, message] of refused)
      expect(() => new Field({ shape } as never)).toThrow(message);
  });

  it('lets a rule word take a field written as a declaration', () => {
    expect(unique({ shape: { type: 'string' } } as Field).role).toEqual({ unique: true });
    expect(() => unique({ shape: { type: 'string', minLenght: 1 } } as never)).toThrow(
      'shape.minLenght',
    );
  });

  // The facade judges the FORM of a generator, never the name: `Generators.register` may
  // still be called after `entity()`, and the registry refuses an unknown name at apply.
  it('refuses a generator that is not a name, and takes a name it does not answer yet', () => {
    const shape = { type: 'string' } as const;
    const refused: readonly (readonly [unknown, string])[] = [
      [3, 'lifecycle.create.generate: Expected string, got number.'],
      [undefined, 'lifecycle.create: Instance does not have at least 1 properties.'],
      [() => 'x', 'lifecycle.create.generate: Expected a JSON value — got function'],
    ];
    for (const [generate, message] of refused) {
      expect(
        () => new Field({ shape, lifecycle: { create: { generate } } } as never),
      ).toThrow(message);
    }

    expect(
      () => new Field({ shape, lifecycle: { create: { generate: 'ulid' } } } as never),
    ).not.toThrow();
  });

  it('refuses a default its own shape does not admit, named like any refusal', () => {
    const declaration = {
      shape: { type: 'string', maxLength: 3 },
      lifecycle: { create: { value: 'hello' } },
    } as const;

    expect(new FieldDeclarationValidator(declaration).verdict.success).toBe(false);
    expect(() => new Field(declaration, 'code')).toThrow(
      /Field 'code': the default "hello" is not valid/,
    );
  });

  it('reports every fault at once, not the first', () => {
    const verdict = new FieldDeclarationValidator({
      shape: 42,
      lifecycle: { update: 'nawak' },
      nawak: 7,
    }).verdict;
    expect(verdict.success).toBe(false);
    if (!verdict.success) {
      expect(verdict.errors.map((e) => e.path)).toEqual([
        ['nawak'],
        ['shape'],
        ['lifecycle', 'update'],
      ]);
    }
  });

  /**
   * A contradiction is a PAIR, and each half is legal on its own — which is why an axis is
   * handed the whole declaration beside its name. A primary key that admits null states one
   * legal `role` and one legal `shape`; a collection carries no column an index could sit on.
   */
  it('refuses a pair whose halves are each legal', () => {
    class Target extends entity({ id: primary() }) {}

    expect(() => nullable(primary())).toThrow(/A primary key cannot be null/);
    expect(() => optional(primary())).toThrow(/A primary key cannot be null/);
    expect(() => unique(many(Target))).toThrow(/many\(\) has no column of its own/);
    expect(() => indexed(many(Target))).toThrow(/many\(\) has no column of its own/);

    expect(() => unique(ref(Target))).not.toThrow();
    expect(() => nullable(ref(Target))).not.toThrow();
    expect(() => indexed(primary())).not.toThrow();
  });

  it('accepts everything the vocabulary builds', () => {
    expect(() =>
      entity({
        id: primary(),
        title: text({ default: 'x' }),
        note: optional(text()),
        at: created(),
        seen: updated(),
        tags: list(text()),
        status: oneOf('draft', 'live', { default: 'draft' }),
      }),
    ).not.toThrow();
  });

  it('takes a plain role — the object a config or another language writes', () => {
    const f = new Field(
      { shape: { type: 'string' }, role: { unique: true } } as never,
      'slug',
    );
    expect(new Role(f).unique).toBe(true);
  });

  it('takes a plain object — a config, plain JS, a card another language wrote', () => {
    const plain = { shape: { type: 'string', minLength: 3 } } as unknown as Field<string>;
    const Foreign = entity({ id: primary(), title: plain });
    const field = Foreign.getFields().title;
    expect(field).toBeInstanceOf(Field);
    expect(typeof field.with).toBe('function');

    const short = Foreign.validate({ id: 'x', title: 'ab' });
    expect(short.success).toBe(false);
  });

  it('refuses a key no axis states, naming the ones that are legal', () => {
    expect(() => new Field({ shape: { type: 'string' }, nawak: 42 } as never)).toThrow(
      'nawak: Unknown key. It takes "shape", "role", "lifecycle", "boundary".',
    );
  });

  it('refuses a card carrying __proto__, and pollutes nothing on its way out', () => {
    // `Object.assign(this, init)` would copy through [[Set]], firing the `__proto__`
    // setter: the field would lose `with` and gain whatever the sender put there.
    const hostile = JSON.parse(
      '{"shape":{"type":"string"},"__proto__":{"polluted":true}}',
    );

    expect(() => new Field(hostile)).toThrow('__proto__: Unknown key');
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
  });

  it('a field built from the vocabulary is the same thing', () => {
    expect(text()).toBeInstanceOf(Field);
    expect(text({ description: 'x' }).shape).toEqual({
      type: 'string',
      description: 'x',
    });
  });
});

describe('the schema facade', () => {
  class Post extends entity({ id: primary(), title: text() }) {}

  it('survives a row carrying __proto__ — the same hole `Field` closed', () => {
    // `Object.assign(this, data)` writes through [[Set]]: a `__proto__` key from a parsed
    // JSON row fires the setter and replaces the instance's prototype.
    const hostile = JSON.parse('{"title":"x","__proto__":{"polluted":true}}');
    const post = new Post(hostile);

    expect(Object.getPrototypeOf(post)).toBe(Post.prototype);
    expect((post as unknown as { polluted?: boolean }).polluted).toBeUndefined();
    expect(({} as { polluted?: boolean }).polluted).toBeUndefined();
    expect(post.title).toBe('x');
  });

  it('takes the row it is given', () => {
    expect(new Post({ id: 'p1', title: 'Hi' }).title).toBe('Hi');
    expect(Object.keys(new Post({ title: 'Hi' }))).toEqual(['title']);
  });

  it('every entity is a Schema — the derivation chain ends there', () => {
    expect(new Post({ title: 'x' })).toBeInstanceOf(Schema);
    expect(new (Post.pick('title'))({ title: 'x' })).toBeInstanceOf(Schema);
  });
});
