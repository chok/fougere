import { NotFoundError, type FougereError } from '@fougere/core';
import { statusOf, type ResponseResult } from '@fougere/http';
import type { RouteDefinition } from './RouteDefinition.js';

/** What a route answers over HTTP, and under which status: read by the door that answers and by the document that says so. */
export class RouteAnswer {
  constructor(private readonly route: RouteDefinition) {}

  /** The status of a success, `isEmpty` when it has nothing to say. */
  status(isEmpty: boolean): number {
    return this.route.successStatus ?? (isEmpty ? 204 : this.route.creates ? 201 : 200);
  }

  response(answer: unknown): ResponseResult {
    if (this.isMissing(answer))
      return RouteAnswer.refusal(
        new NotFoundError(`No row answers ${this.route.method} ${this.route.path}.`),
      );
    if (this.isEmpty(answer)) return { status: this.status(true), data: null };

    return {
      status: this.status(false),
      data: this.route.cardinality === 'page' ? RouteAnswer.pageOf(answer) : answer,
    };
  }

  static refusal(failure: FougereError): ResponseResult {
    return { status: statusOf(failure), data: failure.toJSON() };
  }

  /** A row nothing holds, or one a removal did not find. */
  private isMissing(answer: unknown): boolean {
    const { method, cardinality } = this.route;
    if (method === 'DELETE' && typeof answer === 'boolean') return !answer;

    return (
      (answer === null || answer === undefined) &&
      (cardinality === 'maybe' || cardinality === 'one')
    );
  }

  private isEmpty(answer: unknown): boolean {
    const isRemoved = this.route.method === 'DELETE' && answer === true;

    return (
      isRemoved ||
      answer === undefined ||
      (answer === null && this.route.answersNothing === true)
    );
  }

  /** What a list carries beside its rows is lost in JSON, unless it is written as fields. */
  private static pageOf(answer: unknown): unknown {
    if (!Array.isArray(answer)) return answer;
    const { total, hasMore, endCursor } = answer as {
      total?: number;
      hasMore?: boolean;
      endCursor?: string;
    };

    return { items: [...answer], total, hasMore, endCursor };
  }
}
