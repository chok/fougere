import type { EntityAddress } from './EntityAddress.js';
import type { CallDoor } from './CallDoor.js';
import type { DoorInput } from './DoorInput.js';
import { GraphQLDocument } from './GraphQLDocument.js';
import type { GraphQLSchema } from './GraphQLTypes.js';

/** The root field GraphQL gives each operation. */
export class GraphQLDoor implements CallDoor {
  readonly name = 'graphql';

  constructor(private readonly address: EntityAddress) {}

  async call(op: string, { id, input }: DoorInput = {}): Promise<unknown> {
    const { app, name, entity, surface } = this.address;
    const { executeOn, rootFieldOf, schemaOf } = await import('@fougere/adapter-graphql');
    const rootField = rootFieldOf(app, { address: name, op }, surface);
    const document =
      rootField &&
      GraphQLDocument.forField(
        schemaOf(app, surface) as unknown as GraphQLSchema,
        rootField,
        entity,
      );
    if (!document) throw new Error(`[checkDoors] GraphQL serves no ${name}.${op}`);

    const query = document.text({
      ...(id === undefined ? {} : { [this.address.rowParameter(op)]: id }),
      ...(input === undefined ? {} : { input }),
    });
    const { data, errors } = await executeOn(app, { query, state: {}, surface });
    if (errors?.length) throw new Error(`[checkDoors] GraphQL: ${errors[0]!.message}`);

    return document.answerIn(data);
  }
}
