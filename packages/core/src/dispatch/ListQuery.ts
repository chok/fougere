import { ValidationFailedError } from '@fougere/error';
import { ANONYMOUS_SCHEMA_NAME, Boundary, EmbeddedFields, InputRefusal, Shapes, Visibility, type Field, type Fields, type SchemaView, type Shape } from '@fougere/schema';
import { comparisonOf } from '../storage/Comparison.js';
import type { ListOptions } from '../storage/ListOptions.js';
import { anchorOf } from '../wire/anchorOf.js';
import { LIST_OPTION_KEYS, LIST_OPTION_SHAPES } from '../storage/Storage.js';

/**
 * A list's options as a URL writes them: text values, criteria by field name.
 * Ex: `?limit=20&name=Bob`.
 */
export class ListQuery {
  /**
   * What a caller may ask about: the fields it sees, of the entities an answer holds when it only holds some.
   * Ex: of `{ posts: Post[] }`, those of `Post`.
   */
  private static seenIn(output: SchemaView): Record<string, Shape> {
    const fields = anchorOf(output).getFields();
    const visibleFields = Visibility.of(fields).output;
    const seen = Object.fromEntries(Object.entries(Visibility.of(output.getFields()).output)
      .filter(([name]) => !Object.hasOwn(fields, name) || Object.hasOwn(visibleFields, name))
      .map(([name, field]) => [name, field.shape]));
    if (output.name !== ANONYMOUS_SCHEMA_NAME) return seen;

    return { ...ListQuery.nestedShapes(seen), ...seen };
  }

  /** The seen fields rows are kept with: a view's own additions and what an answer says beside its rows are not. */
  static visibleShapesOf(output: SchemaView): Record<string, Shape> {
    const seen = ListQuery.seenIn(output);
    if (output.name === ANONYMOUS_SCHEMA_NAME && !output.derivation) {
      return ListQuery.nestedShapes(Object.fromEntries(Object.entries(output.getFields()).map(([name, field]) => [name, field.shape])));
    }
    const fields = anchorOf(output).getFields();

    return Object.fromEntries(Object.entries(seen).filter(([name]) => Object.hasOwn(fields, name)));
  }

  private static nestedShapes(shapes: Record<string, Shape>): Record<string, Shape> {
    return Object.assign({}, ...Object.values(shapes).map(ListQuery.propertiesOf)) as Record<string, Shape>;
  }

  private static propertiesOf(shape: Shape): Record<string, Shape> {
    const base = Shapes.of(shape).base;
    if (base?.type === 'array' && base.items) return ListQuery.propertiesOf(base.items as Shape);
    const properties = Object.entries((base?.properties ?? {}) as Record<string, Shape & { writeOnly?: boolean }>);

    return Object.fromEntries(properties.filter(([, { writeOnly }]) => !writeOnly));
  }

  /** Each answer to a question about a hidden field would tell one more letter of it. */
  private static refuseHidden({ where, orderBy }: ListOptions, seen: Record<string, Shape>): void {
    const hidden = [...Object.keys(where ?? {}), ...(orderBy === undefined ? [] : [orderBy])].find((name) => !Object.hasOwn(seen, name));
    if (hidden === undefined) return;

    throw new ValidationFailedError(
      `${hidden}: ${InputRefusal.unknownField}`,
      { details: [{ path: [hidden], message: InputRefusal.unknownField }] },
    );
  }

  /** The fields a criterion may name, those of the entities an answer holds included. */
  private static fieldsOf(output: SchemaView): Fields {
    const inside = Object.values(output.getFields()).map(({ shape }) => EmbeddedFields.of(shape)?.entityFields ?? {});

    return { ...Object.assign({}, ...inside) as Fields, ...anchorOf(output).getFields() };
  }

  /** A caller says a value as it reads it: `price: 1099` is compared as the 10.99 a row holds. */
  private static converted(where: Record<string, unknown>, fields: Fields): Record<string, unknown> {
    const convert = (name: string, field: Field, value: unknown): unknown => {
      if (Array.isArray(value)) return value.map((one) => convert(name, field, one));
      const comparison = comparisonOf(field, value);
      if (comparison) return Object.fromEntries(Object.entries(comparison).map(([comparing, bound]) => [comparing, ListQuery.IN_WORDS.has(comparing) ? bound : convert(name, field, bound)]));
      const verdict = value === null || value === undefined ? { value } : Boundary.of(field).decode(value);

      if ('value' in verdict) return verdict.value;

      throw new ValidationFailedError(`${name}: ${verdict.message}`, { details: [{ path: [name], message: verdict.message }] });
    };

    return Object.fromEntries(Object.entries(where).map(([name, value]) => [name, fields[name] ? convert(name, fields[name], value) : value]));
  }

  private static readonly IN_WORDS: ReadonlySet<string> = new Set(['contains', 'isNull']);

  static read(query: Record<string, unknown> | undefined, output: SchemaView | undefined): Record<string, unknown> | undefined {
    if (!query) return query;
    const seen = output && ListQuery.seenIn(output);

    const options: Record<string, unknown> = {};
    const where: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(query)) {
      const shape = LIST_OPTION_KEYS.includes(key) ? undefined : seen?.[key];
      if (shape && typeof value !== 'object') where[key] = Shapes.fromText(shape, value);
      else options[key] = Shapes.fromText(LIST_OPTION_SHAPES[key], value);
    }
    const converted = Object.entries((options.where ?? {}) as Record<string, unknown>)
      .map(([name, value]) => [name, typeof value === 'string' ? Shapes.fromText(seen?.[name], value) : value]);
    const criteria = { ...Object.fromEntries(converted), ...where };
    const asked = Object.keys(criteria).length === 0 ? options : { ...options, where: criteria };
    if (seen) ListQuery.refuseHidden(asked, seen);

    return output && asked.where ? { ...asked, where: ListQuery.converted(asked.where as Record<string, unknown>, ListQuery.fieldsOf(output)) } : asked;
  }
}

const COMPARED = new Set(['string', 'integer', 'number', 'boolean']);

/**
 * The fields a caller may filter a list by, each one value: those it sees of the rows the list answers.
 * Ex: `?status=draft` over REST, `posts(status: draft)` over GraphQL.
 */
export function criteriaOf(output: SchemaView): Record<string, Shape> {
  return Object.fromEntries(Object.entries(ListQuery.visibleShapesOf(output))
    .filter(([, shape]) => COMPARED.has(String(Shapes.of(shape).base?.type)))
    .map(([name, { readOnly: _written, ...shape }]: [string, Shape & { readOnly?: boolean }]) => [name, shape as Shape]));
}
