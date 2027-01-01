import { writable, type Readable } from 'svelte/store';
import type { FougereError } from '@fougere/core/contract';
import {
  FacadeOperation,
  fetcher,
  LatestRequest,
  mountedReads,
  ResultPage,
  type CallInputOf,
  type ReadOf,
  type Answer,
  type FacadeName,
  type Rows,
} from '@fougere/app/client';
import type { QueryState } from './QueryState.js';

export interface QueryStore<T> extends Readable<QueryState<T>> {
  refresh(): Promise<void>;
  /** Unregister from the link. Call it from `onDestroy` when a component unmounts. */
  dispose(): void;
}

export function useQuery<
  Handler,
  Address extends string,
  Op extends ReadOf<Handler, Address>,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
  input?: CallInputOf<Handler, Address, Op>,
  opts?: { immediate?: boolean },
): QueryStore<Answer<Handler, Op>> {
  const operation = new FacadeOperation(facade, op);
  const immediate = opts?.immediate !== false;

  const store = writable<QueryState<Answer<Handler, Op>>>({
    data: null,
    items: [],
    loading: immediate,
    error: null,
  });

  const latest = new LatestRequest();

  async function refresh(): Promise<void> {
    const isLatest = latest.start();
    store.update((state) => ({ ...state, loading: true, error: null }));
    try {
      const data = await operation.send(fetcher, input);
      if (!isLatest()) return;
      const { items, total, hasMore } = new ResultPage<Rows<Answer<Handler, Op>>>(data);
      store.set({ data, items, total, hasMore, loading: false, error: null });
    } catch (err) {
      if (isLatest())
        store.set({ data: null, items: [], loading: false, error: err as FougereError });
    }
  }

  const unmount = mountedReads.add(operation.address, {
    key: () => operation.key(input),
    refresh: () => void refresh(),
  });
  if (immediate) void refresh();

  return {
    subscribe: store.subscribe,
    refresh,
    dispose: unmount,
  };
}
