import { kebabOf, RouteAddress, OperationName, type ProtocolConfig } from '@fougere/core';
import type { HttpMethod } from '@fougere/http';
import { pluralOf, Shapes } from '@fougere/schema';
import type { RestRoute } from '../RestProtocol.js';
import type { FrondLike } from './AppLike.js';
import type { OperationMeta } from './OperationMeta.js';
import { RestPath } from './RestPath.js';
import { RowChange } from './RowChange.js';

const CRUD = new Set(['list', 'findById', 'create', 'update', 'delete']);

/** Where an operation answers on REST: what was stated, else what its contract derives. */
export class OperationAddress {
  /** Where REST is mounted when `protocols.rest.prefix` says nothing. */
  static readonly PREFIX = '/api';

  constructor(
    private readonly protocols: ProtocolConfig | undefined,
    private readonly frond: Pick<FrondLike, 'name' | 'protocols'>,
    private readonly address: string,
    private readonly operation: string,
    private readonly meta: OperationMeta,
  ) {}

  static prefixOf(protocols: ProtocolConfig | undefined): string {
    return RestPath.join(protocols?.rest?.prefix ?? OperationAddress.PREFIX);
  }

  /** What the frond said of this route, then what the app says of a frond that is not its own. */
  get settings(): RestRoute {
    const key = new RouteAddress({
      address: this.address,
      operation: this.operation,
    }).toString();

    return { ...this.meta.protocols?.rest, ...this.protocols?.rest?.overrides?.[key] };
  }

  get method(): HttpMethod {
    return this.settings.method ?? this.derivedMethod();
  }

  get path(): string {
    const segment = this.frond.protocols?.rest?.path ?? this.frond.name;

    return RestPath.join(
      OperationAddress.prefixOf(this.protocols),
      segment,
      this.settings.path ?? this.derivedPath(),
    );
  }

  private derivedMethod(): HttpMethod {
    const { kind } = this.meta;
    if (!kind) {
      throw new Error(
        `REST cannot project '${this.operation}' without its resolved operation kind. ` +
          'Build routes from App.operationsFor(), the EffectiveOperation table produced by core.',
      );
    }
    if (kind === 'query') return 'GET';
    if (new OperationName(this.operation).isRemoval()) return 'DELETE';

    const change = RowChange.in(this.meta);
    if (!change) return 'POST';

    return change.isWhole ? 'PUT' : 'PATCH';
  }

  /** What designates a row comes before the operation, what it requires besides after it; a list holds no place in a path. */
  private derivedPath(): string {
    const inBody = RowChange.in(this.meta)?.fields ?? [];
    const required = (this.meta.binding ?? []).flatMap(({ source, optional }) =>
      source.kind === 'param' &&
      !optional &&
      !inBody.includes(source.name) &&
      Shapes.withoutNull(source.shape)?.type !== 'array'
        ? [source]
        : [],
    );
    const segments = (parameters: typeof required) =>
      parameters.map(({ name }) => `:${name}`);
    const verb = CRUD.has(this.operation) ? [] : [kebabOf(this.operation)];

    return [
      pluralOf(this.address),
      ...segments(required.filter(({ identifies }) => identifies)),
      ...verb,
      ...segments(required.filter(({ identifies }) => !identifies)),
    ].join('/');
  }
}
