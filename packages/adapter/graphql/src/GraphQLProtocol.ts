import { Format, upperFirst, type Accepted } from '@fougere/schema';
import {
  BootError,
  listens,
  Protocols,
  type EffectiveOperation,
  type Reason,
} from '@fougere/core';
import { answer } from './app.js';
import { AppSchemas } from './app/AppSchemas.js';
import { ServedOperation } from './operation/ServedOperation.js';
import { GRAPHQL_PATH } from './request/GraphQLRequest.js';

const GRAPHQL = Format.object('protocol/graphql').closed();

declare module '@fougere/core' {
  interface FougereProtocols {
    graphql: Accepted<typeof GRAPHQL>;
  }
  interface FougereOperationProtocols {
    /** The root field this op answers to — `posts` rather than the derived name. */
    graphql?: string;
  }
}

/** What the boot asks of GraphQL: where an operation answers, and whether every schema of the app can be built. */
class GraphQLProtocol {
  static answersAt(operation: EffectiveOperation): string | undefined {
    if (listens(operation) || !operation.signature) return undefined;
    const root = operation.kind === 'query' ? 'query' : 'mutation';

    return `${root} ${ServedOperation.rootFieldOf(operation.name, upperFirst(operation.handler.address), operation)}`;
  }

  static refusals(app: Parameters<typeof AppSchemas.for>[0]): Reason[] {
    const schemas = AppSchemas.for(app);

    return schemas.surfaces.flatMap((surface) => {
      try {
        schemas.at(surface);

        return [];
      } catch (refusal) {
        return GraphQLProtocol.reasonsOf(refusal).map((reason) =>
          surface === undefined
            ? reason
            : { ...reason, message: `Surface '${surface}': ${reason.message}` },
        );
      }
    });
  }

  private static reasonsOf(refusal: unknown): readonly Reason[] {
    if (refusal instanceof BootError) return refusal.reasons;
    const message = refusal instanceof Error ? refusal.message : String(refusal);

    return [
      {
        code: 'graphql-schema-refused',
        subject: 'protocols.graphql',
        message,
        cause: refusal,
      },
    ];
  }
}

Protocols.register('graphql', {
  format: GRAPHQL,
  answersAt: GraphQLProtocol.answersAt,
  built: GraphQLProtocol.refusals,
  mountedAt: () => GRAPHQL_PATH,
  answer,
});
