import { ANONYMOUS_SCHEMA_NAME, InputRefusal, Shapes, Visibility, type SchemaView, type Shape } from '@fougere/schema';
import type { ListOptions } from '../storage/ListOptions.js';
import { ErrorCode } from '../wire/ErrorCode.js';
import { FougereError } from '../wire/FougereError.js';
import { LIST_OPTION_KEYS } from '../storage/Storage.js';

/**
 * A list's options as a URL writes them: text values, criteria by field name.
 * Ex: `?limit=20&name=Bob`.
 */
export class ListQuery {
  private static readonly SHAPES = {
    limit: { type: 'integer' },
    offset: { type: 'integer' },
    page: { type: 'integer' },
    count: { type: 'boolean' },
  } as const;

  /**
   * What a caller may ask about: the fields it sees, of the entities an answer holds when it only holds some.
   * Ex: of `{ posts: Post[] }`, those of `Post`.
   */
  private static seenIn(output: SchemaView): Record<string, Shape> {
    const seen = Object.fromEntries(Object.entries(Visibility.of(output.getFields()).output).map(([name, field]) => [name, field.shape]));
    if (output.name !== ANONYMOUS_SCHEMA_NAME) return seen;

    return Object.assign({}, ...Object.values(seen).map(ListQuery.heldBy), seen) as Record<string, Shape>;
  }

  private static heldBy(shape: Shape): Record<string, Shape> {
    const base = Shapes.of(shape).base;
    if (base?.type === 'array' && base.items) return ListQuery.heldBy(base.items as Shape);
    const held = Object.entries((base?.properties ?? {}) as Record<string, Shape & { writeOnly?: boolean }>);

    return Object.fromEntries(held.filter(([, { writeOnly }]) => !writeOnly));
  }

  /** Each answer to a question about a hidden field would tell one more letter of it. */
  private static refuseHidden({ where, orderBy }: ListOptions, seen: Record<string, Shape>): void {
    const hidden = [...Object.keys(where ?? {}), ...(orderBy === undefined ? [] : [orderBy])].find((name) => !Object.hasOwn(seen, name));
    if (hidden === undefined) return;

    throw new FougereError({
      code: ErrorCode.VALIDATION_FAILED,
      message: `${hidden}: ${InputRefusal.unknownField}`,
      details: [{ path: [hidden], message: InputRefusal.unknownField }],
    });
  }

  static read(query: Record<string, unknown> | undefined, output: SchemaView | undefined): Record<string, unknown> | undefined {
    if (!query) return query;
    const seen = output && ListQuery.seenIn(output);

    const options: Record<string, unknown> = {};
    const where: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(query)) {
      const shape = LIST_OPTION_KEYS.includes(key) ? undefined : seen?.[key];
      if (shape && typeof value === 'string') where[key] = Shapes.fromText(shape, value);
      else options[key] = Shapes.fromText(ListQuery.SHAPES[key as keyof typeof ListQuery.SHAPES], value);
    }
    const asked = Object.keys(where).length === 0 ? options : { ...options, where: { ...(options.where as Record<string, unknown> | undefined), ...where } };
    if (seen) ListQuery.refuseHidden(asked, seen);

    return asked;
  }
}
