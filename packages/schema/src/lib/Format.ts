import type { JsonSchema } from './JsonSchema.js';
import { SchemaError } from '../SchemaError.js';

type JsonFormat = JsonSchema | boolean;

const BASE_URL = 'https://fougere.dev/schema/';

const absolute = (id?: string): string | undefined =>
  id === undefined || id.includes('://') ? id : `${BASE_URL}${id}`;

/** The values a format lets in, as a type — `Accepted<typeof Lifecycle.format>`. */
export type Accepted<F> = F extends Format<infer T> ? T : never;

/**
 * A format, written as keys; its JSON Schema and its type are produced.
 * Ex: `Format.of('axis/tenancy').key('scope', Format.tokens(SCOPES)).closed()`.
 */
export class Format<T = unknown> {
  static readonly anything = new Format<unknown>(true);
  static readonly text = new Format<string>({ type: 'string' });
  static readonly flag = new Format<boolean>({ type: 'boolean' });
  static readonly number = new Format<number>({ type: 'number' });
  static readonly count = new Format<number>({ type: 'integer', minimum: 0 });

  declare readonly _admits?: T;

  protected constructor(
    private readonly json: JsonFormat,
    readonly id?: string,
  ) {}

  /** `Format.tokens(['now', 'optional'])` → `Unknown value. It takes "now", "optional".` */
  static tokens<const Words extends readonly string[]>(words: Words): Format<Words[number]> {
    return new Format({ enum: [...words] });
  }

  /** A map whose keys are the caller's to choose — `{ 'post.list': { path } }` — each value one format. */
  static recordOf<Value>(format: Format<Value>): Format<Record<string, Value>> {
    return new Format({ type: 'object', additionalProperties: format.schema });
  }

  /** `enum`, `required` — a list of one format, so `enum: 'draft'` is refused as the scalar it is. */
  static listOf<Value>(format: Format<Value>): Format<Value[]> {
    return new Format({ type: 'array', items: format.schema });
  }

  /**
   * A list of fixed length, a format per place.
   * Ex: `['string', 'null']`.
   */
  static tuple<const Places extends readonly Format<unknown>[]>(
    ...places: Places
  ): Format<{ -readonly [K in keyof Places]: Accepted<Places[K]> }> {
    return new Format({
      type: 'array',
      prefixItems: places.map((place) => place.schema),
      minItems: places.length,
      maxItems: places.length,
    });
  }

  /** A format pointing at another by its `$id`, for one that contains itself. */
  static ref(id: string): Format<unknown> {
    return new Format({ $ref: absolute(id) as string });
  }

  /** A word or anything else, told apart by type. */
  static either<Word, Other>(word: Format<Word>, otherwise: Format<Other>): Format<Word | Other> {
    return new Format({
      if: { type: 'string' },
      then: word.schema as JsonSchema,
      else: otherwise.schema as JsonSchema,
    });
  }

  /** One of these keys and no other — `{ value }` or `{ generate }`, never both and never neither. */
  static exactlyOne<Keys extends Record<string, Format<unknown>>>(
    keys: Keys,
  ): Format<{ [K in keyof Keys]: { [P in K]: Accepted<Keys[K]> } }[keyof Keys]> {
    return new Format({
      type: 'object',
      properties: Object.fromEntries(
        Object.entries(keys).map(([key, format]) => [key, format.schema]),
      ),
      propertyNames: { enum: Object.keys(keys) },
      minProperties: 1,
      maxProperties: 1,
    });
  }

  /** A name resolves under this project's own space; another one states its whole `$id`. */
  static of(id?: string): ObjectFormat<object> {
    return new ObjectFormat(absolute(id));
  }

  /** What `of` does for an object, for a format that is not one — `either`, a list of words. */
  static named<Value>(id: string, format: Format<Value>): Format<Value> {
    const absoluteId = absolute(id) as string;

    return new Format({ $id: absoluteId, ...(format.schema as JsonSchema) }, absoluteId);
  }

  /** The type JSON Schema cannot carry: a generator's name, a thunk to an entity. */
  as<Value>(): Format<Value> {
    return this as unknown as Format<Value>;
  }

  get schema(): JsonFormat {
    return this.json;
  }
}

export class ObjectFormat<T extends object> extends Format<T> {
  private readonly keys = new Map<string, JsonFormat>();
  private readonly citedFormats = new Map<string, JsonSchema>();
  private readonly requiredKeys: string[] = [];

  constructor(id?: string) {
    super(true, id);
  }

  key<Name extends string, Value>(
    name: Name,
    format: Format<Value>,
  ): ObjectFormat<T & { [K in Name]?: Value }> {
    this.keys.set(name, format.schema);

    return this as ObjectFormat<T & { [K in Name]?: Value }>;
  }

  /** A key carried whole and pointed at by its `$id`, so it keeps an identity of its own. */
  cites<Name extends string, Value>(
    name: Name,
    format: Format<Value>,
  ): ObjectFormat<T & { [K in Name]?: Value }> {
    if (!format.id) {
      throw new SchemaError(
        `A format cited as '${name}' states no \`$id\`, so nothing can point at it.`,
      );
    }
    this.keys.set(name, { $ref: format.id });
    this.citedFormats.set(name, format.schema as JsonSchema);

    return this as ObjectFormat<T & { [K in Name]?: Value }>;
  }

  needs<Name extends keyof T & string>(
    ...names: Name[]
  ): ObjectFormat<Omit<T, Name> & Required<Pick<T, Name>>> {
    this.requiredKeys.push(...names);

    return this as unknown as ObjectFormat<Omit<T, Name> & Required<Pick<T, Name>>>;
  }

  /** These keys and no other: a name nothing states is refused UNDER that name. */
  closed(): Format<{ [K in keyof T]: T[K] }> {
    return new Format(
      {
        ...(this.id ? { $id: this.id } : {}),
        type: 'object',
        properties: Object.fromEntries(this.keys),
        propertyNames: { enum: [...this.keys.keys()] },
        ...(this.requiredKeys.length ? { required: [...this.requiredKeys] } : {}),
        ...(this.citedFormats.size ? { $defs: Object.fromEntries(this.citedFormats) } : {}),
      },
      this.id,
    );
  }
}
