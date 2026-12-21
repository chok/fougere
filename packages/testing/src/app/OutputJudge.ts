import type { App, AppMiddleware, OperationContext } from '@fougere/core';
import { Boundaries, dotted, Field, FieldValueValidator, Role, Visibility, type Fields, type SchemaView, type Shape } from '@fougere/schema';

type Contract = NonNullable<ReturnType<NonNullable<ReturnType<App['operationsFor']>>['get']>>;
type Property = Shape & { writeOnly?: boolean };

/** Refuses an answer whose values its operation's output forbids, in the process that answers it. */
export class OutputJudge {
  private readonly judged = new WeakMap<SchemaView, Fields>();

  private constructor(private readonly app: App) {}

  /** Judges every operation this app answers from now on. */
  static watch(app: App): void {
    app.use(new OutputJudge(app).middleware);
  }

  private readonly middleware: AppMiddleware = async (context, next) => {
    const answer = await next();
    if (!context.toAnotherProcess) this.judge(context, answer);

    return answer;
  };

  private judge(context: OperationContext, answer: unknown): void {
    const contract = this.contractOf(context);
    if (!contract?.output) return;

    const fields = this.fieldsOf(contract.output);
    const refusals = rowsOf(answer, contract, fields).flatMap((row) => refusalsIn(fields, row));
    if (refusals.length === 0) return;

    throw new Error(
      `[output] '${context.address}.${context.operation}' answers what ${contract.output.name ?? 'its output'} forbids: ${[...new Set(refusals)].join(', ')}`,
    );
  }

  private contractOf({ address, operation, frond, handler }: OperationContext): Contract | undefined {
    const surfaces = this.app.fronds
      .filter((one) => one.name === frond)
      .flatMap((one) => one.handlers.filter((entry) => entry.address === address).map((entry) => entry.surface));

    return surfaces
      .map((surface) => this.app.operationsFor(address, surface)?.get(operation))
      .find((contract) => contract?.implementation.className === handler);
  }

  private fieldsOf(output: SchemaView): Fields {
    const known = this.judged.get(output);
    if (known) return known;

    const leaving = Object.entries(Visibility.of(output.getFields()).output)
      .filter(([, field]) => !Role.of(field).isCollection() && !encodedByName(field))
      .map(([key, field]) => [key, new Field({ shape: withoutClosedKeys(field.shape) })] as const);
    const fields = Object.fromEntries(leaving) as Fields;
    this.judged.set(output, fields);

    return fields;
  }
}

function rowsOf(answer: unknown, contract: Contract, fields: Fields): Record<string, unknown>[] {
  const items = (answer as { items?: unknown } | null | undefined)?.items;
  const paged = Array.isArray(items) && (contract.cardinality === 'page' || !('items' in fields));
  const rows: unknown[] = Array.isArray(answer) ? answer : paged ? items : [answer];

  return rows.filter((row): row is Record<string, unknown> => typeof row === 'object' && row !== null);
}

function refusalsIn(fields: Fields, row: Record<string, unknown>): string[] {
  return Object.entries(fields).filter(([key]) => row[key] !== undefined).flatMap(([key, field]) => {
    const verdict = FieldValueValidator.of(field).validate(row[key]);

    return 'message' in verdict ? [`${dotted([key, ...(verdict.path ?? [])])}: ${verdict.message}`] : [];
  });
}

/** Whether a named encoder writes the value in a form its shape does not describe. */
function encodedByName(field: Field): boolean {
  const { boundary } = field;
  const rules = typeof boundary === 'string' ? Boundaries.aliases.find(boundary) : boundary;

  return typeof rules?.out === 'object' && rules.out.encode !== 'isoDate';
}

/** The shape of a value once it left: `json(User)` without the `password` the door takes out. */
function withoutClosedKeys(shape: Shape): Shape {
  if (shape.items) return { ...shape, items: withoutClosedKeys(shape.items as Shape) } as Shape;
  if (!shape.properties) return shape;

  const open = Object.entries(shape.properties as Record<string, Property>).filter(([, property]) => !property.writeOnly);
  const kept = new Set(open.map(([key]) => key));

  return {
    ...shape,
    properties: Object.fromEntries(open.map(([key, property]) => [key, withoutClosedKeys(property)])),
    ...(shape.required && { required: (shape.required as string[]).filter((key) => kept.has(key)) }),
  } as Shape;
}
