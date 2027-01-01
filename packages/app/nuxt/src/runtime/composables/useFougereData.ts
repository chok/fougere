import {
  useAsyncData,
  useRequestEvent,
  useRequestFetch,
  refreshNuxtData,
} from '#imports';
import {
  ref,
  computed,
  toValue,
  onScopeDispose,
  type MaybeRef,
  type MaybeRefOrGetter,
} from 'vue';
import {
  FacadeOperation,
  mountedReads,
  ResultPage,
  type CallInputOf,
  type KnownCriteria,
  type ReadOf,
  type Answer,
  type RefusedError,
  type FacadeName,
  type Rows,
  type Fetcher,
} from '@fougere/app/client';
import { ReadFailure } from './ReadFailure.js';

/**
 * Reads an operation, and again when its input changes or a command changes what it reads.
 * Awaited, the page waits for the rows; without `await` it shows at once and they follow.
 */
export function useQuery<
  Handler,
  Address extends string,
  Op extends ReadOf<Handler, Address>,
  const Input extends CallInputOf<Handler, Address, Op> = CallInputOf<
    Handler,
    Address,
    Op
  >,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
  input?:
    | MaybeRef<CallInputOf<Handler, Address, Op> | undefined>
    | (() =>
        | (Input & KnownCriteria<Input, CallInputOf<Handler, Address, Op>>)
        | undefined),
  opts?: { immediate?: boolean },
) {
  type Answered = Answer<Handler, Op>;
  const operation = new FacadeOperation(facade, op);
  const asked = () =>
    toValue(input as MaybeRefOrGetter<CallInputOf<Handler, Address, Op> | undefined>);
  const key = () => operation.key(asked());
  const fetcher = useRequestFetch() as Fetcher;
  const event = useRequestEvent();

  if (import.meta.client) onScopeDispose(mountedReads.add(operation.address, { key }));

  const read = useAsyncData(
    key,
    () =>
      operation.send(fetcher, asked()).catch((failure: unknown) => {
        throw ReadFailure.toNuxt(failure, event);
      }),
    { default: () => null, immediate: opts?.immediate !== false },
  );
  const page = computed(() => new ResultPage<Rows<Answered>>(read.data.value));
  const view = {
    data: read.data,
    items: computed(() => page.value.items),
    total: computed(() => page.value.total),
    hasMore: computed(() => page.value.hasMore),
    loading: read.pending,
    error: computed(
      () => ReadFailure.refusalIn(read.error.value) as RefusedError<Address, Op> | null,
    ),
    refresh: read.refresh as () => Promise<void>,
  };

  return Object.assign(
    read.then(() => view),
    view,
  );
}

export function useCommand<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
>(facade: FacadeName<Handler, Address>, op: Op) {
  type Answered = Answer<Handler, Op>;
  const operation = new FacadeOperation(facade, op);
  const fetcher = useRequestFetch() as Fetcher;
  const loading = ref(false);
  const error = ref<RefusedError<Address, Op> | null>(null);

  async function execute(
    input?: CallInputOf<Handler, Address, Op>,
  ): Promise<Answered | null> {
    loading.value = true;
    error.value = null;
    try {
      const answer = await operation.send(fetcher, input);
      const keys = mountedReads.keysOf(operation.address);
      if (keys.length) await refreshNuxtData(keys);

      return answer;
    } catch (err) {
      error.value = err as RefusedError<Address, Op>;

      return null;
    } finally {
      loading.value = false;
    }
  }

  return { execute, loading, error };
}
