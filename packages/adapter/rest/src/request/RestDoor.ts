import type { Door } from '@fougere/core';
import type { HttpCarrier, ResponseResult } from '@fougere/http';
import { Shapes } from '@fougere/schema';
import { RouteAnswer } from '../route/RouteAnswer.js';
import type { RouteDefinition } from '../route/RouteDefinition.js';
import type { RestInvocation } from './RestInvocation.js';
import type { RestRequest } from './RestRequest.js';

type RestDoorType = Door<RestRequest, RestInvocation, ResponseResult>;

/** REST's door for one route. */
export class RestDoor implements RestDoorType {
  readonly name = 'rest';
  readonly carries = 'http';
  readonly address: string;

  constructor(private readonly route: RouteDefinition) {
    this.address = route.address;
  }

  carrier = ({ headers }: RestRequest): HttpCarrier => ({
    request: headers,
    response: new Headers(),
  });

  decode = async ({
    params,
    query,
    body,
    state,
  }: RestRequest): Promise<RestInvocation> => {
    const { method, inputFields } = this.route;
    const input = method === 'GET' && inputFields ? this.inputIn(query) : await body();

    return { params, query, input, state };
  };

  run = (invocation: RestInvocation): Promise<unknown> => this.route.handler(invocation);

  encode: RestDoorType['encode'] = (outcome, _request, carrier) => {
    const answer =
      'refused' in outcome
        ? RouteAnswer.refusal(outcome.refused)
        : new RouteAnswer(this.route).response(outcome.answered);
    const cookies = (carrier as HttpCarrier | undefined)?.response.getSetCookie() ?? [];

    return cookies.length === 0
      ? answer
      : { ...answer, headers: { ...answer.headers, 'set-cookie': cookies } };
  };

  /** A GET has no body: its input is in the query, each field read as its shape says. */
  private inputIn(query: Record<string, unknown>): Record<string, unknown> {
    return Object.fromEntries(
      Object.entries(this.route.inputFields ?? {})
        .filter(([name]) => query[name] !== undefined)
        .map(([name, { shape }]) => [name, Shapes.fromQuery(shape, query[name])]),
    );
  }
}
