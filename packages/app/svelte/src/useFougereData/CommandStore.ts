import { writable, get, type Readable } from 'svelte/store';
import type { ErrorCode, FougereError } from '@fougere/core/contract';
import {
  FacadeOperation,
  fetcher,
  mountedReads,
  type CallInputOf,
  type CallInput,
  type Answer,
  type Refused,
  type FacadeName,
} from '@fougere/app/client';

export interface CommandStore<
  T,
  Refused extends ErrorCode = ErrorCode,
  Input = CallInput,
> extends Readable<{
  loading: boolean;
  error: (FougereError & { readonly code: Refused }) | null;
}> {
  /** The answer, or `null` when the call was refused — the refusal is in `error`, and nothing is thrown. */
  execute(input?: Input): Promise<T | null>;
}

export function useCommand<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
): CommandStore<
  Answer<Handler, Op>,
  Refused<Address, Op>,
  CallInputOf<Handler, Address, Op>
> {
  const operation = new FacadeOperation(facade, op);
  const store = writable<{ loading: boolean; error: FougereError | null }>({
    loading: false,
    error: null,
  });

  return {
    subscribe: store.subscribe,
    async execute(
      input?: CallInputOf<Handler, Address, Op>,
    ): Promise<Answer<Handler, Op> | null> {
      store.set({ loading: true, error: null });
      try {
        const answer = await operation.send(fetcher, input);
        mountedReads.refresh(operation.address);
        store.set({ loading: false, error: null });

        return answer;
      } catch (err) {
        store.set({ loading: false, error: err as FougereError });

        return null;
      }
    },
  };
}

/** Read a store's current value without subscribing — used by `useFormFor`. */
export { get };
