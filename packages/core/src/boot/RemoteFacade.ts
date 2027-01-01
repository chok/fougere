import { FougereError } from '@fougere/error';
import { OutputView } from '../dispatch/OutputView.js';
import { OperationCall } from '../dispatch/OperationCall.js';
import type { DeclaredError } from '../wire/OperationRefusals.js';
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
    /** The errors an operation throws, when its frond is in this project. */
    private readonly errorsOf: (operation: string) => readonly DeclaredError[],
    private readonly surface?: string,
  ) {}

  async execute(operation: string, sent?: Partial<InvocationContext>): Promise<unknown> {
    const { address, surface } = this;
    const router = await this.router.onSurface(surface);
    const { frond, transport, outputs, kinds } = await router.route(address);
    const reached = {
      address,
      frond,
      operation,
      kind: kinds.get(operation) ?? 'command',
      toAnotherProcess: true,
    } as const;

    const answer = await OperationCall.receive(reached, sent, this.state).run(
      this.middlewares(),
      async (invocation) => {
        try {
          return await transport(
            { frond, address: SurfaceAddress.write(address, surface), op: operation },
            invocation,
          );
        } catch (error) {
          throw this.asDeclared(error, operation);
        }
      },
    );
    const contract = outputs.get(operation);

    return OutputView.decode(contract, answer);
  }

  /** An error of the project under its own class, so `instanceof` answers as it does in one process. */
  private asDeclared(error: unknown, operation: string): unknown {
    if (!(error instanceof FougereError)) return error;
    const errorClass = this.errorsOf(operation).find(
      (declared) => declared.code === error.code && declared.kind === error.kind,
    );

    return typeof errorClass === 'function' && !(error instanceof errorClass)
      ? RemoteFacade.recreate(error, errorClass)
      : error;
  }

  /** The same error under its own class, whose constructor is not run: what it was given stayed in the other process. */
  private static recreate(
    { message, cause, details, address, operation, trackingId }: FougereError,
    errorClass: abstract new (...args: never[]) => FougereError,
  ): FougereError {
    const error = Reflect.construct(
      FougereError,
      [message, { cause, details, address, operation, trackingId }],
      errorClass,
    ) as FougereError;
    error.stack = `${error.name}: ${message}`;

    return error;
  }
}
