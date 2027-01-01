import type { OperationContract } from '@fougere/core';
import {
  Boundaries,
  dotted,
  Field,
  FieldValueValidator,
  Role,
  Visibility,
  type Fields,
  type SchemaView,
  type Shape,
} from '@fougere/schema';

/** The fields of an output as they leave, which is what an answer is judged by. */
export class AnswerFields {
  private readonly fields: Fields;

  constructor(output: SchemaView) {
    this.fields = Object.fromEntries(
      Object.entries(new Visibility(output.getFields()).output)
        .filter(
          ([, field]) =>
            new Role(field).relation?.kind !== 'many' &&
            !AnswerFields.isEncodedByName(field),
        )
        .map(([name, field]) => [
          name,
          new Field({ shape: AnswerFields.open(field.shape) }),
        ]),
    );
  }

  /** What the values of an answer break, each named by its path. */
  refusalsOf(answer: unknown, cardinality: OperationContract['cardinality']): string[] {
    return this.rowsOf(answer, cardinality).flatMap((row) =>
      Object.entries(this.fields)
        .filter(([name]) => row[name] !== undefined)
        .flatMap(([name, field]) => {
          const verdict = new FieldValueValidator(field).validate(row[name]);

          return 'message' in verdict
            ? [`${dotted([name, ...(verdict.path ?? [])])}: ${verdict.message}`]
            : [];
        }),
    );
  }

  /** The rows of an answer, a page's under `items` unless the entity has a field of that name. */
  private rowsOf(
    answer: unknown,
    cardinality: OperationContract['cardinality'],
  ): Record<string, unknown>[] {
    const items = (answer as { items?: unknown } | null | undefined)?.items;
    const isPage =
      Array.isArray(items) &&
      (cardinality === 'page' || !Object.hasOwn(this.fields, 'items'));
    const rows: unknown[] = Array.isArray(answer) ? answer : isPage ? items : [answer];

    return rows.filter(
      (row): row is Record<string, unknown> => typeof row === 'object' && row !== null,
    );
  }

  /** Whether a named encoder writes the value in a form its shape does not describe. */
  private static isEncodedByName({ boundary }: Field): boolean {
    const rules =
      typeof boundary === 'string' ? Boundaries.aliases.find(boundary) : boundary;

    return typeof rules?.out === 'object' && rules.out.encode !== 'isoDate';
  }

  /** The shape of a value once it left: `json(User)` without the `password` the door takes out. */
  private static open(shape: Shape): Shape {
    if (shape.items) return { ...shape, items: AnswerFields.open(shape.items) };
    if (!shape.properties) return shape;
    const visible = Object.entries(
      shape.properties as Record<string, Shape & { writeOnly?: boolean }>,
    ).filter(([, property]) => !property.writeOnly);
    const names = visible.map(([name]) => name);

    return {
      ...shape,
      properties: Object.fromEntries(
        visible.map(([name, property]) => [name, AnswerFields.open(property)]),
      ),
      ...(shape.required && {
        required: shape.required.filter((name) => names.includes(name)),
      }),
    };
  }
}
