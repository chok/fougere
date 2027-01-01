import { Role, Visibility, type SchemaView } from '@fougere/schema';
import type { GraphQLField, GraphQLSchema, GraphQLType } from './GraphQLTypes.js';

/** One operation as a GraphQL document, written from the types its schema publishes. */
export class GraphQLDocument {
  private constructor(
    private readonly kind: 'query' | 'mutation',
    private readonly field: GraphQLField,
    private readonly entity: SchemaView,
  ) {}

  /** `undefined` when the schema has no such root field. */
  static forField(
    schema: GraphQLSchema,
    rootField: string,
    entity: SchemaView,
  ): GraphQLDocument | undefined {
    const query = schema.getQueryType()?.getFields()[rootField];
    if (query) return new GraphQLDocument('query', query, entity);
    const mutation = schema.getMutationType()?.getFields()[rootField];

    return mutation && new GraphQLDocument('mutation', mutation, entity);
  }

  /** The text that sends these arguments, and asks every field of what comes back. */
  text(sent: Record<string, unknown> = {}): string {
    const values = Object.entries(sent).map(
      ([name, value]) =>
        `${name}: ${GraphQLDocument.literal(value, this.field.args.find((argument) => argument.name === name)?.type)}`,
    );

    return `${this.kind} { ${this.field.name}${values.length > 0 ? `(${values.join(', ')})` : ''}${this.selection()} }`;
  }

  /** What the root field answered. */
  answerIn(data: unknown): unknown {
    return (data as Record<string, unknown> | null | undefined)?.[this.field.name];
  }

  /** The entity's own fields, a page's rows one level down; its relations are other rows, left out. */
  private selection(): string {
    const answered = GraphQLDocument.named(this.field.type).getFields?.();
    if (!answered) return '';
    const items =
      Object.hasOwn(answered, 'items') && Object.hasOwn(answered, 'hasMore')
        ? answered.items
        : undefined;
    const row = items
      ? (GraphQLDocument.named(items.type).getFields?.() ?? {})
      : answered;
    const own = Object.entries(new Visibility(this.entity.getFields()).output)
      .filter(([, field]) => !new Role(field).relation)
      .map(([name]) => name);
    const asked = Object.values(row)
      .filter(({ name }) => own.includes(name))
      .map(GraphQLDocument.asked)
      .join(' ');

    return items ? ` { items { ${asked} } }` : ` { ${asked} }`;
  }

  private static asked(this: void, { name, type }: GraphQLField): string {
    const fields = GraphQLDocument.named(type).getFields?.();

    return fields
      ? `${name} { ${Object.values(fields).map(GraphQLDocument.asked).join(' ')} }`
      : name;
  }

  /** A value as GraphQL writes it, an enum by the name its type gives it. */
  private static literal(value: unknown, type?: GraphQLType): string {
    if (value === null || value === undefined) return 'null';
    if (Array.isArray(value))
      return `[${value.map((item) => GraphQLDocument.literal(item, type)).join(', ')}]`;
    const expected = type && GraphQLDocument.named(type);
    const choice = expected?.getValues?.().find((candidate) => candidate.value === value);
    if (choice) return choice.name;
    if (typeof value !== 'object') return JSON.stringify(value);

    const fields = expected?.getFields?.() ?? {};

    return `{${Object.entries(value)
      .map(
        ([name, member]) =>
          `${name}: ${GraphQLDocument.literal(member, fields[name]?.type)}`,
      )
      .join(', ')}}`;
  }

  /** The type under its lists and its `!`. */
  private static named(type: GraphQLType): GraphQLType {
    return type.ofType ? GraphQLDocument.named(type.ofType) : type;
  }
}
