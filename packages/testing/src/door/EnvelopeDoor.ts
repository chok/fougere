import { answer } from '@fougere/app/answer';
import { frameCall, unframeResponse } from '@fougere/transport-http/client';
import type { DoorInput } from './DoorInput.js';
import { LocalDoor } from './LocalDoor.js';

/** The call envelope a page sends. */
export class EnvelopeDoor extends LocalDoor {
  override readonly name = 'rpc';

  override async call(op: string, sent?: DoorInput): Promise<unknown> {
    const { app, name, surface } = this.address;
    const call = { address: name, op };
    const response = await answer(
      app,
      new Request(`http://localhost/_fougere/call${surface ? `/${surface}` : ''}`, {
        method: 'POST',
        body: JSON.stringify(frameCall(call, this.invocation(op, sent), 1)),
      }),
      { state: {} },
    );

    return unframeResponse(await response!.json(), call);
  }
}
