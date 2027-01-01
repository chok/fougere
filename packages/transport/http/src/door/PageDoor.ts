import { BadRequestError, NotFoundError, type Transport } from '@fougere/core/contract';
import type { RpcCall } from '../jsonrpc/RpcCall.js';
import { RpcMessage } from '../jsonrpc/RpcMessage.js';
import type { PageDoorOptions } from './PageDoorOptions.js';
import { RpcDoor } from './RpcDoor.js';

/** The door a page calls through: its state is what the host resolved, whatever the page sent. */
export class PageDoor extends RpcDoor {
  readonly carries?: string;

  constructor(
    runner: Transport,
    private readonly options: PageDoorOptions,
  ) {
    super(runner);
    if (options.carrier !== undefined) this.carries = 'http';
  }

  carrier(): unknown {
    return this.options.carrier;
  }

  async decode(raw: unknown): Promise<RpcCall> {
    const { address, op, sent } = new RpcMessage(raw).call();
    const { params = {}, query = {}, input, args, trace } = sent;
    if (args !== undefined) {
      throw new BadRequestError(
        `${address}.${op}: a page sends params, query and input, not \`args\` (only fronds send \`args\`).`,
        { address, operation: op },
      );
    }
    if (await this.options.listens?.(address, op)) {
      throw new NotFoundError(
        `${address}.${op} is called by an announcement, never by a page: call the command that announces it.`,
        { address, operation: op },
      );
    }

    return {
      address,
      op,
      invocation: { params, query, input, state: this.options.state, trace },
    };
  }
}
