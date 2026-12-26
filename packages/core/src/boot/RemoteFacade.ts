import { decoded } from '../dispatch/decoded.js';
import { OperationCall } from '../dispatch/OperationCall.js';
import type { AppMiddleware } from '../wire/AppMiddleware.js';
import type { InvocationContext } from '../wire/InvocationContext.js';
import type { StateShape } from '../wire/StateShape.js';
import { SurfaceAddress } from '../wire/SurfaceAddress.js';
import type { RemoteRouter } from './RemoteRouter.js';

/** The facade of an address another process serves; a caller cannot tell it from a local one. */
export class RemoteFacade {
  constructor(
    private readonly address: string,
    private readonly router: RemoteRouter,
    private readonly middlewares: () => AppMiddleware[],
    private readonly state: StateShape,
    private readonly surface?: string,
  ) {}

  /** One call of an operation, answered by the process that serves it. */
  async execute(operation: string, sent?: Partial<InvocationContext>): Promise<unknown> {
    const { address, surface } = this;
    const router = await this.router.onSurface(surface);
    const { frond, transport, outputs, kinds } = await router.route(address);
    const reached = { address, frond, operation, kind: kinds.get(operation) ?? 'command', toAnotherProcess: true } as const;

    const answer = await OperationCall.receive(reached, sent, this.state)
      .run(this.middlewares(), (invocation) => transport({ frond, address: SurfaceAddress.write(address, surface), op: operation }, invocation));
    const contract = outputs.get(operation);

    return decoded(contract?.output, answer, contract?.cardinality);
  }
}
