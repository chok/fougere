import { listens } from '@fougere/core';
import { Visibility } from '@fougere/schema';
import type { AppLike, FrondLike, HandlerEntry } from './AppLike.js';
import type { GenerateRoutesOptions } from './GenerateRoutesOptions.js';
import { OperationAddress } from './OperationAddress.js';
import type { OperationMeta } from './OperationMeta.js';
import type { RouteDefinition } from './RouteDefinition.js';

/** The routes of an app: one per operation, of every address its process serves. */
export class AppRoutes {
  constructor(
    private readonly app: AppLike,
    private readonly options: GenerateRoutesOptions = {},
  ) {}

  get all(): RouteDefinition[] {
    return this.app.fronds.flatMap((frond) =>
      [...new Set(frond.handlers.map((handler) => handler.address))].flatMap((address) =>
        this.at(frond, address),
      ),
    );
  }

  private at(frond: FrondLike, address: string): RouteDefinition[] {
    const { surface, filter } = this.options;
    const facade = this.app.facadeFor(address, surface);
    if (!facade || (filter && !filter(address, frond.name))) return [];
    if (!surface && this.handlerAt(frond, address)?.exposed === false) return [];

    return this.operationsAt(address).map(([name, meta]) =>
      this.route(frond, address, name, meta, facade[name]),
    );
  }

  private handlerAt({ handlers }: FrondLike, address: string): HandlerEntry | undefined {
    const { surface } = this.options;
    const atAddress = handlers.filter((handler) => handler.address === address);

    return (
      (surface ? atAddress.find((handler) => handler.surface === surface) : undefined) ??
      atAddress.find((handler) => !handler.surface)
    );
  }

  /** Those a caller of this process reaches: neither served elsewhere, nor called by an announcement. */
  private operationsAt(address: string): [string, OperationMeta][] {
    const effective = this.app.operationsFor(address, this.options.surface);
    if (!effective)
      throw new Error(
        `REST cannot project '${address}' without its EffectiveOperation table.`,
      );

    return [...effective].filter(
      ([, meta]) => meta.placement !== 'remote' && !listens(meta),
    );
  }

  private route(
    frond: FrondLike,
    address: string,
    operationName: string,
    meta: OperationMeta,
    call: Function | undefined,
  ): RouteDefinition {
    if (typeof call !== 'function')
      throw new Error(
        `REST EffectiveOperation table exposes '${operationName}' but its facade does not.`,
      );

    const { method, path, settings } = new OperationAddress(
      this.app.protocols,
      frond,
      address,
      operationName,
      meta,
    );
    const designatesRow =
      meta.binding?.some(
        ({ source }) => source.kind === 'param' && Boolean(source.identifies),
      ) ?? false;

    return {
      method,
      path,
      operationName,
      address,
      handler: (invocation) => call(invocation),
      inputFields: meta.input && new Visibility(meta.input.getFields()).input,
      outputFields: meta.output && new Visibility(meta.output.getFields()).output,
      successStatus: settings.status,
      ...(settings.responses && { responses: settings.responses }),
      cardinality: meta.cardinality,
      answersNothing: meta.signature ? !meta.signature.returnType : !meta.output,
      creates: method === 'POST' && meta.cardinality === 'one' && !designatesRow,
      ...(meta.description && { description: meta.description }),
    };
  }
}
