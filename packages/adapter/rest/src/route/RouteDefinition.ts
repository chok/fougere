import type { Cardinality } from '@fougere/core';
import type { HttpMethod } from '@fougere/http';
import type { Fields } from '@fougere/schema';
import type { RestRoute } from '../RestProtocol.js';

/** Where one operation answers on REST, and what its door and its document read of it. */
export interface RouteDefinition {
  method: HttpMethod;
  path: string;
  operationName: string;
  /** Where the operation answers — `checkout` in `checkout.pay`. */
  address: string;
  /** Handler facade method to call (receives InvocationContext). */
  handler: (invocation: unknown) => Promise<unknown>;
  /** Input schema (for validation / JSON schema generation). */
  inputFields?: Fields;
  /** Output schema (for JSON schema generation). */
  outputFields?: Fields;
  /** Explicit success status, from `protocols.rest.status` — it wins over what the contract reads as. */
  successStatus?: number;
  /** How much the op answers — a page goes out as `{ items, total, hasMore, endCursor }`, a missing row as 404. */
  cardinality?: Cardinality;
  /** A POST on the collection answering one row: what it answers did not exist before, so 201. */
  creates?: boolean;
  /** The method answers nothing, `void`: 204, where `null` is an answer. */
  answersNothing?: boolean;
  /**
   * What the op may answer besides its own, as OpenAPI's `responses`.
   * Ex: a door wrapper's redirect.
   */
  responses?: RestRoute['responses'];
  /** The operation in words — the method's own doc sentence, carried by the contract. */
  description?: string;
}
