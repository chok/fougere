import {
  UnauthorizedError,
  type FrondCall,
  type InvocationContext,
  type Transport,
} from '@fougere/core/contract';
import type { RpcCall } from '../jsonrpc/RpcCall.js';
import { RpcMessage } from '../jsonrpc/RpcMessage.js';
import type { PeerDoorOptions } from './PeerDoorOptions.js';
import { RpcDoor } from './RpcDoor.js';

/** The door a process calls another through: what the sender judged is not judged again. */
export class PeerDoor extends RpcDoor {
  constructor(
    runner: Transport,
    private readonly options: PeerDoorOptions = {},
  ) {
    super(runner);
  }

  async decode(raw: unknown): Promise<RpcCall> {
    const { address, op, sent } = new RpcMessage(raw).call();
    const { params = {}, query = {}, input, args, trace, runAt } = sent;
    const { state, caller } = await this.sender({ address, op }, sent);

    return {
      address,
      op,
      invocation: {
        params,
        query,
        input,
        ...(args === undefined ? {} : { args }),
        state,
        trace,
        ...(runAt === undefined ? {} : { runAt }),
        ...(caller === undefined ? {} : { caller }),
        fromAnotherProcess: true,
      },
    };
  }

  /** Who sends it and for whom: read off the signature where calls are verified, taken as sent otherwise. */
  private async sender(
    call: FrondCall,
    sent: Partial<InvocationContext>,
  ): Promise<{ state: Record<string, unknown>; caller?: string }> {
    const { params = {}, query = {}, input, args, runAt, identity, state = {} } = sent;
    if (!this.options.verify) return { state };
    if (!identity) throw PeerDoor.refusal('this receiver takes signed calls only', call);

    try {
      return await this.options.verify(identity, {
        ...call,
        params,
        query,
        input,
        args,
        runAt,
      });
    } catch (failure) {
      throw PeerDoor.refusal(
        (failure as Error)?.message ?? 'unverifiable identity',
        call,
      );
    }
  }

  private static refusal(why: string, { address, op }: FrondCall): UnauthorizedError {
    return new UnauthorizedError(`Refused: ${why}`, { address, operation: op });
  }
}
