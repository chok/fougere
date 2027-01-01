import {
  BadRequestError,
  MethodNotAllowedError,
  type Door,
  FougereError,
} from '@fougere/core';
import { statusOf, type HttpCarrier, type ResponseResult } from '@fougere/http';
import {
  getOperationAST,
  parse,
  type DocumentNode,
  type ExecutionResult,
  type GraphQLSchema,
} from 'graphql';
import { GraphQLRun, type GraphQLDocument } from './GraphQLRun.js';

/** What a host hands the GraphQL door — the document still to read, so the door reads it. */
export interface GraphQLReceived {
  /** A POST's body, or a GET's query string. */
  document: () => Promise<GraphQLDocument | undefined>;
  /** GET is the cacheable half of the protocol, so a mutation over it is refused rather than run. */
  readOnly?: boolean;
  state: Record<string, unknown>;
  /** The request's headers — what a cookie-kept state arrives in. None, and the door keeps no state. */
  headers?: Headers;
}

type DecodedDocument = GraphQLDocument & {
  query: string;
  state: Record<string, unknown>;
};
type GraphQLDoorType = Door<GraphQLReceived, DecodedDocument, ResponseResult>;

/** GraphQL's door over one schema: one call per root field and per relation, all within this request. */
export class GraphQLDoor implements GraphQLDoorType {
  readonly name = 'graphql';
  readonly carries = 'http';

  constructor(private readonly schema: GraphQLSchema) {}

  carrier = ({ headers }: GraphQLReceived): HttpCarrier | undefined =>
    headers ? { request: headers, response: new Headers() } : undefined;

  decode = async ({
    document,
    readOnly,
    state,
  }: GraphQLReceived): Promise<DecodedDocument> => {
    const received = await document();
    if (!received?.query) throw new BadRequestError('Missing query');
    if (readOnly) GraphQLDoor.refuseMutation(received.query, received.operationName);

    return { ...received, query: received.query, state };
  };

  run = async ({ state, ...document }: DecodedDocument): Promise<ExecutionResult> =>
    new GraphQLRun(this.schema, state).execute(document);

  encode: GraphQLDoorType['encode'] = (outcome, _received, carrier) => {
    if ('refused' in outcome) return GraphQLDoor.refusal(outcome.refused);
    const cookies = (carrier as HttpCarrier | undefined)?.response.getSetCookie() ?? [];

    return {
      status: 200,
      data: GraphQLRun.publicResult(outcome.answered as ExecutionResult),
      headers: {
        'content-type': 'application/json',
        ...(cookies.length > 0 && { 'set-cookie': cookies }),
      },
    };
  };

  private static refusal(refused: FougereError): ResponseResult {
    const status = statusOf(refused);
    const { message, code } = refused.toJSON();

    return {
      status,
      data: { errors: [{ message, extensions: { code } }] },
      ...(status === 405 ? { headers: { allow: 'POST' } } : {}),
    };
  }

  private static refuseMutation(query: string, operationName: string | undefined): void {
    const operation = getOperationAST(GraphQLDoor.parsed(query), operationName);
    if (operation && operation.operation !== 'query')
      throw new MethodNotAllowedError('Only GraphQL queries may be executed over GET');
  }

  private static parsed(query: string): DocumentNode {
    try {
      return parse(query);
    } catch (cause) {
      throw new BadRequestError(FougereError.from(cause).message, { cause });
    }
  }
}
