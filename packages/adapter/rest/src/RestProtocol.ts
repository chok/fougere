import {
  Fronds,
  listens,
  Protocols,
  RouteAddress,
  type EffectiveOperation,
  type FrondDescriptor,
} from '@fougere/core';
import { HTTP_METHODS } from '@fougere/http';
import { Format, type Accepted } from '@fougere/schema';
import { answer } from './app.js';
import { OperationAddress } from './route/OperationAddress.js';
import { RouteTable } from './route/RouteTable.js';

/** Where one operation answers, when what its contract derives is not what it should be. */
const RESPONSE = Format.object()
  .key('status', Format.count)
  .key('headers', Format.listOf(Format.text))
  .closed();

const ROUTE = Format.object('protocol/rest/route')
  .key('method', Format.tokens(HTTP_METHODS))
  .key('path', Format.text)
  .key('status', Format.count)
  .key('responses', Format.listOf(RESPONSE))
  .closed();

const OPENAPI = Format.object('protocol/rest/openapi')
  .key('ui', Format.either(Format.tokens(['swagger', 'scalar'] as const), Format.flag))
  .closed();

const REST = Format.object('protocol/rest')
  .key('prefix', Format.text)
  /** Publish what REST serves at `{prefix}/openapi.json`. Nothing without it. */
  .key('openapi', OPENAPI)
  .key('overrides', Format.recordOf(ROUTE))
  .closed();

const FROND = Format.object('protocol/rest/frond').key('path', Format.text).closed();

export type RestRoute = Accepted<typeof ROUTE>;

declare module '@fougere/core' {
  interface FougereProtocols {
    rest: Accepted<typeof REST>;
  }
  interface FougereOperationProtocols {
    rest?: RestRoute;
  }
  interface FougereFrondProtocols {
    rest?: Accepted<typeof FROND>;
  }
}

type RestOptions = Accepted<typeof REST>;

/** What the boot asks of REST: whether its entry may say what it says, and where each operation answers. */
class RestProtocol {
  /** An override of `fougere.config.ts` names an operation of a frond whose files are not here; any other says it in its own. */
  static refusals(
    { overrides = {} }: RestOptions,
    fronds: readonly FrondDescriptor[],
  ): string[] {
    return Object.entries(overrides).flatMap(([key, route]) => {
      const operation = RouteAddress.parse(key);
      if (!operation)
        return [`overrides: '${key}' names no address. An op is named '<address>.<op>'.`];

      const owner = Fronds.list(fronds).find((frond) => frond.serves(operation.address));
      if (!owner)
        return [
          `overrides: '${key}' — no frond serves the address '${operation.address}'.`,
        ];
      if (!owner.isScanned()) return [];

      return [
        `overrides: '${key}' belongs to ${owner.name}, whose frond.config.ts is in this project — state it there:\n` +
          `  ${owner.source.path}/frond.config.ts → operations: { '${key}': { rest: ${JSON.stringify(route)} } }`,
      ];
    });
  }

  static answersAt(
    operation: EffectiveOperation,
    options: RestOptions,
    frond: FrondDescriptor,
  ): string | undefined {
    if (listens(operation)) return undefined;
    const { method, path } = new OperationAddress(
      { rest: options },
      frond,
      operation.handler.address,
      operation.name,
      operation,
    );

    return `${method} ${path}`;
  }
}

Protocols.register('rest', {
  format: REST,
  port: 'Rest',
  refusals: RestProtocol.refusals,
  built: (app) => RouteTable.for(app).conflicts(),
  answersAt: RestProtocol.answersAt,
  mountedAt: (options: RestOptions) => OperationAddress.prefixOf({ rest: options }),
  answer,
});
