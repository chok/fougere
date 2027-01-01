import { ValidationFailedError } from '@fougere/error';
import {
  ANONYMOUS_SCHEMA_NAME,
  Boundary,
  EmbeddedFields,
  InputRefusal,
  Shapes,
  Visibility,
  type Field,
  type Fields,
  type SchemaView,
  type Shape,
} from '@fougere/schema';
import { Criterion } from '../storage/Criterion.js';
import {
  LIST_OPTION_KEYS,
  LIST_OPTION_SHAPES,
  type ListOptions,
} from '../storage/ListOptions.js';
import { anchorOf } from '../wire/anchorOf.js';

type Options = Record<string, unknown>;
type ShapesByName = Record<string, Shape & { readOnly?: boolean; writeOnly?: boolean }>;

/**
 * How a caller asks for the rows an operation answers: as a URL writes it, text values and criteria by field name.
 * Ex: `?limit=20&name=Bob`.
 */
export class ListQuery {
  /** The types a criterion compares as one value. */
  private static readonly COMPARED: ReadonlySet<string> = new Set([
    'string',
    'integer',
    'number',
    'boolean',
  ]);

  /** The comparisons whose bound is a word of their own, never a value of the field. */
  private static readonly IN_WORDS: ReadonlySet<string> = new Set(['contains', 'isNull']);

  /** The fields of the rows, those of a view being the fields of the entity it is cut from. */
  private readonly fields: Fields;

  constructor(private readonly output: SchemaView | undefined) {
    this.fields = output ? anchorOf(output).getFields() : {};
  }

  /**
   * The fields a caller may filter by, each one value.
   * Ex: `?status=draft` over REST, `posts(status: draft)` over GraphQL.
   */
  get criteria(): Record<string, Shape> {
    return Object.fromEntries(
      Object.entries(this.rowShapes)
        .filter(([, shape]) =>
          ListQuery.COMPARED.has(String(Shapes.withoutNull(shape)?.type)),
        )
        .map(([name, { readOnly: _written, ...shape }]) => [name, shape]),
    );
  }

  /** The options it states, each text read as what its field or its option is. */
  read(query: Options): Options {
    const { visibleShapes } = this;
    const options: Options = {};
    const where: Options = {};
    for (const [key, value] of Object.entries(query)) {
      const shape = LIST_OPTION_KEYS.includes(key) ? undefined : visibleShapes[key];
      if (shape && typeof value !== 'object') where[key] = Shapes.fromText(shape, value);
      else options[key] = Shapes.fromText(LIST_OPTION_SHAPES[key], value);
    }
    const stated = Object.entries(options.where ?? {}).map(([name, value]) => [
      name,
      typeof value === 'string' ? Shapes.fromText(visibleShapes[name], value) : value,
    ]);
    const criteria: Options = { ...Object.fromEntries(stated), ...where };
    if (this.output) this.refuseHidden(criteria, options);

    return Object.keys(criteria).length === 0
      ? options
      : { ...options, where: this.decoded(criteria) };
  }

  /**
   * What a caller may ask about: the fields it sees, of the entities an answer holds when it only holds some.
   * Ex: of `{ posts: Post[] }`, those of `Post`.
   */
  private get visibleShapes(): ShapesByName {
    const { output, fields } = this;
    if (!output) return {};
    const visibleFields = new Visibility(fields).output;
    const visible = ListQuery.shapesOf(
      Object.fromEntries(
        Object.entries(new Visibility(output.getFields()).output).filter(
          ([name]) => !Object.hasOwn(fields, name) || Object.hasOwn(visibleFields, name),
        ),
      ),
    );

    return output.name === ANONYMOUS_SCHEMA_NAME
      ? { ...this.nestedShapes(visible), ...visible }
      : visible;
  }

  /** Those of the rows themselves, and not of what stands around them. */
  private get rowShapes(): ShapesByName {
    const { output, fields } = this;
    if (output?.name === ANONYMOUS_SCHEMA_NAME && !output.derivation)
      return this.nestedShapes(ListQuery.shapesOf(output.getFields()));

    return Object.fromEntries(
      Object.entries(this.visibleShapes).filter(([name]) => Object.hasOwn(fields, name)),
    );
  }

  private static shapesOf(fields: Fields): ShapesByName {
    return Object.fromEntries(
      Object.entries(fields).map(([name, { shape }]) => [name, shape]),
    );
  }

  private nestedShapes(shapes: ShapesByName): ShapesByName {
    return Object.fromEntries(
      Object.values(shapes).flatMap((shape) => this.propertiesOf(shape)),
    );
  }

  private propertiesOf(shape: Shape): [string, ShapesByName[string]][] {
    const base = Shapes.withoutNull(shape);
    if (base?.type === 'array' && base.items) return this.propertiesOf(base.items);
    const properties = (base?.properties ?? {}) as ShapesByName;

    return Object.entries(properties).filter(([, { writeOnly }]) => !writeOnly);
  }

  private refuseHidden(criteria: Options, { orderBy }: ListOptions): void {
    const names = [...Object.keys(criteria), ...(orderBy === undefined ? [] : [orderBy])];
    const hidden = names.find((name) => !Object.hasOwn(this.visibleShapes, name));
    if (hidden !== undefined) this.refuse(hidden, InputRefusal.unknownField);
  }

  private decoded(criteria: Options): Options {
    const inside = Object.values(this.output?.getFields() ?? {}).map(
      ({ shape }) => EmbeddedFields.in(shape)?.entityFields ?? {},
    );
    const fields: Fields = Object.assign({}, ...inside, this.fields);

    return Object.fromEntries(
      Object.entries(criteria).map(([name, value]) => [
        name,
        fields[name] ? this.decode(name, fields[name], value) : value,
      ]),
    );
  }

  private decode(name: string, field: Field, value: unknown): unknown {
    if (value === null || value === undefined) return value;
    if (Array.isArray(value)) return value.map((one) => this.decode(name, field, one));
    const criterion = Criterion.in(field, value);
    if (criterion) {
      return Object.fromEntries(
        Object.entries(criterion.comparison).map(([comparison, bound]) => [
          comparison,
          ListQuery.IN_WORDS.has(comparison) ? bound : this.decode(name, field, bound),
        ]),
      );
    }
    const verdict = new Boundary(field).decode(value);

    return 'value' in verdict ? verdict.value : this.refuse(name, verdict.message);
  }

  private refuse(name: string, message: string): never {
    throw new ValidationFailedError(`${name}: ${message}`, {
      details: { errors: [{ path: [name], message }] },
    });
  }
}
