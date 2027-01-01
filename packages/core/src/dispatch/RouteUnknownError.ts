import { NotFoundError } from '@fougere/error';
import type { Call } from '../wire/Call.js';
import { RPC_ADDRESS } from '../wire/RpcAnswer.js';

/** No route answers a call. Ex: `Unknown operation 'draft' on 'post'. It serves list, findById.` */
export class RouteUnknownError extends NotFoundError {
  /** `served` is what its address answers here. */
  constructor({ address: route }: Call, served: readonly string[]) {
    const { address, operation } = route;
    const list = served.join(', ');
    const message =
      address === RPC_ADDRESS
        ? `Unknown rpc operation '${operation}'. ${list ? `It serves ${list}.` : 'It serves nothing.'}`
        : list
          ? `Unknown operation '${operation}' on '${address}'. It serves ${list}.`
          : `No route serves '${route}'`;
    super(message, { address, operation });
  }
}
