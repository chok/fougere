import {
  ErrorParser,
  ErrorRecord,
  NotFoundError,
  OperationRefusals,
  type TypeRef,
} from '@fougere/core';
import { statusOf } from '@fougere/http';
import { upperFirst } from '@fougere/schema';
import type { OperationMeta } from '../route/OperationMeta.js';
import { RouteAnswer } from '../route/RouteAnswer.js';
import type { RouteDefinition } from '../route/RouteDefinition.js';
import type { NamedSchemas } from './NamedSchemas.js';
import type { JsonObject } from './OpenApiDocument.js';

/** What a route may answer, by status: its success, what a door wrapper answers in its place, then its refusals. */
export class OperationResponses {
  private static readonly PRIMITIVES = new Set(['string', 'number', 'boolean']);

  constructor(
    private readonly route: RouteDefinition,
    private readonly meta: OperationMeta,
    private readonly designatesRow: boolean,
    private readonly schemas: NamedSchemas,
  ) {}

  get byStatus(): Record<string, JsonObject> {
    return { ...this.success, ...this.wrapperAnswers, ...this.refusals };
  }

  private get success(): Record<string, JsonObject> {
    const isEmpty = this.answersNothing();
    const status = new RouteAnswer(this.route).status(isEmpty);

    return {
      [status]: isEmpty
        ? { description: 'Done, nothing to answer.' }
        : {
            description: 'Answered.',
            content: { 'application/json': { schema: this.answer } },
          },
    };
  }

  /** A removal answering yes or no says it by its status. */
  private answersNothing(): boolean {
    const isRemoval =
      this.route.method === 'DELETE' &&
      this.meta.signature?.returnType?.name === 'boolean';

    return isRemoval || (!this.answersRows() && this.route.answersNothing === true);
  }

  private answersRows(): boolean {
    return this.meta.output !== undefined && this.meta.cardinality !== 'none';
  }

  private get answer(): JsonObject {
    if (!this.answersRows())
      return OperationResponses.valueOf(this.meta.signature?.returnType);

    const row = this.schemas.refOf(
      this.meta.output!,
      `${upperFirst(this.route.operationName)}Output`,
    );
    if (this.meta.cardinality === 'page') return OperationResponses.pageOf(row);

    return this.meta.cardinality === 'many' ? { type: 'array', items: row } : row;
  }

  private get wrapperAnswers(): Record<string, JsonObject> {
    return Object.fromEntries(
      (this.route.responses ?? []).map(({ status, headers }) => [
        String(status),
        {
          description: "Answered in the op's place by a door middleware.",
          ...(headers && {
            headers: Object.fromEntries(
              headers.map((name) => [name, { schema: { type: 'string' } }]),
            ),
          }),
        },
      ]),
    );
  }

  private get refusals(): Record<string, JsonObject> {
    const { kind, input, errors, placement, reach, cardinality } = this.meta;
    const mayMiss =
      this.designatesRow &&
      (this.route.method === 'DELETE' ||
        cardinality === 'one' ||
        cardinality === 'maybe');
    const remote = placement === 'remote' || (reach?.hops ?? 0) > 0;
    const refusals = OperationRefusals.once([
      ...new OperationRefusals({ kind, input, errors, remote }).all,
      ...(mayMiss ? [NotFoundError] : []),
    ]);
    const byStatus = Map.groupBy(refusals, ({ code, kind: family }) =>
      statusOf(ErrorParser.parse({ code, kind: family })),
    );

    return Object.fromEntries(
      [...byStatus].map(([status, sameStatus]) => [
        String(status),
        this.refusal(sameStatus.map(({ code }) => code)),
      ]),
    );
  }

  private refusal(codes: string[]): JsonObject {
    return {
      description: `Refused: ${codes.join(', ')}.`,
      content: {
        'application/json': {
          schema: {
            allOf: [
              this.schemas.refOf(ErrorRecord, 'Refusal'),
              { properties: { code: { enum: codes } } },
            ],
          },
          example: { code: codes[0], message: 'What was refused, in words.' },
        },
      },
    };
  }

  /** An answer no schema describes: a primitive is named, anything else is any JSON. */
  private static valueOf(type: TypeRef | undefined): JsonObject {
    if (!type) return {};
    const { name, array, nullable, undefined: absent } = type;
    const isPrimitive = OperationResponses.PRIMITIVES.has(name);
    if (array) return { type: 'array', items: isPrimitive ? { type: name } : {} };
    if (!isPrimitive) return {};

    return { type: nullable || absent ? [name, 'null'] : name };
  }

  private static pageOf(row: JsonObject): JsonObject {
    return {
      type: 'object',
      properties: {
        items: { type: 'array', items: row },
        total: { type: 'integer' },
        hasMore: { type: 'boolean' },
        endCursor: { type: 'string' },
      },
      required: ['items'],
    };
  }
}
