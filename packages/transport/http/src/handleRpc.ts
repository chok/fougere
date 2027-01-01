import { answerAt, type Answering, type Transport } from '@fougere/core/contract';
import { PeerDoor } from './door/PeerDoor.js';
import type { PeerDoorOptions } from './door/PeerDoorOptions.js';
import type { RpcResponse } from './jsonrpc/RpcResponse.js';

/** What a receiver does with a call of another process. */
export interface ReceiveOptions extends PeerDoorOptions {
  /** The app's cycle, which watches the request; a receiver holding only a runner runs it unwatched. */
  answer?: Answering;
}

/** Answers one message of another process, for a transport of your own. */
export function handleRpc(
  runner: Transport,
  raw: unknown,
  { answer = answerAt, verify }: ReceiveOptions = {},
): Promise<RpcResponse> {
  return answer(new PeerDoor(runner, { verify }), raw);
}
