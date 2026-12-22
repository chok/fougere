import { BootError } from '../BootError.js';
import { ValidationFailedError } from '@fougere/error';
import { Schema, dotted, optional, type Field, type Fields, type SchemaConstructor, type SchemaView } from '@fougere/schema';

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
  static readonly empty = new StateShape(Schema.of({ fields: {} }));

  private constructor(private readonly schema: SchemaView) {}

  /** Two extensions declaring one member refuse: the field that judges it would depend on wiring order. */
  static of(declarations: readonly StateDeclaration[]): StateShape {
    const owners = new Map<string, string>();
    let schema: SchemaConstructor<Fields> = Schema.of({ fields: {} as Fields });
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
    const written = Object.fromEntries(Object.entries(state).filter(([member, value]) => entered[member] !== value));
    if (Object.keys(written).length === 0) return state;

    const result = this.schema.validate(written);
    if (result.success) return { ...state, ...result.data };

    const declared = Object.keys(this.schema.getFields());
    const errors = result.errors.map((error) => ({ ...error, path: ['state', ...error.path] }));

    throw new ValidationFailedError(
      errors.map((error) => `${dotted(error.path)}: ${error.message}`).join(', ')
      + (declared.length ? ` (known state: ${declared.join(', ')})` : ' (this process declares no state)'),
      { details: errors, address, operation },
    );
  }
}
