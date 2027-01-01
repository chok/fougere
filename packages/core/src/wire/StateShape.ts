import { BootError } from '../BootError.js';
import { ValidationFailedError } from '@fougere/error';
import {
  FieldValueValidator,
  InputRefusal,
  Schema,
  dotted,
  optional,
  type Field,
  type Fields,
  type SchemaConstructor,
  type SchemaView,
  type ValidationError,
} from '@fougere/schema';

/** An extension and the members it puts on a call's `state`. */
interface StateDeclaration {
  name: string;
  state?: Readonly<Record<string, Field>>;
}

/**
 * What a call's `state` may hold in this process: the members its extensions declare.
 *
 * Documented: [collectors](https://fougere.dev/docs/access/authentication#what-the-request-state-may-hold).
 */
export class StateShape {
  static readonly empty = new StateShape(Schema.fromFields({ fields: {} }));

  private constructor(private readonly schema: SchemaView) {}

  /** Two extensions declaring one member refuse: the field that judges it would depend on wiring order. */
  static fromDeclarations(declarations: readonly StateDeclaration[]): StateShape {
    const owners = new Map<string, string>();
    let schema: SchemaConstructor<Fields> = Schema.fromFields({ fields: {} });
    for (const { name, state } of declarations) {
      const fields: Fields = {};
      for (const [member, field] of Object.entries(state ?? {})) {
        const owner = owners.get(member);
        if (owner) {
          throw new BootError({
            code: 'state-declared-twice',
            subject: `state.${member}`,
            message: `Two extensions declare '${member}': '${owner}' and '${name}'. Keep one of them out of \`extensions:\`.`,
          });
        }
        owners.set(member, name);
        fields[member] = optional(field);
      }
      schema = schema.extend(fields);
    }

    return new StateShape(schema);
  }

  /** The members written since `entered`, rebuilt by their fields, or a refusal naming the member. */
  judge(
    state: Record<string, unknown>,
    address: string,
    operation: string,
    entered: Record<string, unknown> = {},
  ): Record<string, unknown> {
    const written = Object.fromEntries(
      Object.entries(state).filter(([member, value]) => entered[member] !== value),
    );
    if (Object.keys(written).length === 0) return state;

    const fields = this.schema.getFields();
    const judged: Record<string, unknown> = {};
    const errors: ValidationError[] = [];
    for (const [member, value] of Object.entries(written)) {
      const verdict = StateShape.verdictOn(
        Object.hasOwn(fields, member) ? fields[member] : undefined,
        value,
      );
      if ('message' in verdict)
        errors.push({
          path: ['state', member, ...(verdict.path ?? [])],
          message: verdict.message,
        });
      else judged[member] = verdict.value;
    }
    if (errors.length === 0) return { ...state, ...judged };

    const declared = Object.keys(fields);
    throw new ValidationFailedError(
      errors.map((error) => `${dotted(error.path)}: ${error.message}`).join(', ') +
        (declared.length
          ? ` (known state: ${declared.join(', ')})`
          : ' (this process declares no state)'),
      { details: { errors }, address, operation },
    );
  }

  /** The server writes the state, so a field its entity keeps from callers is one it may write. */
  private static verdictOn(
    field: Field | undefined,
    value: unknown,
  ): ReturnType<FieldValueValidator['parse']> {
    if (!field) return { message: InputRefusal.unknownField };

    return value === undefined ? { value } : new FieldValueValidator(field).parse(value);
  }
}
