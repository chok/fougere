import { useAsyncData, useRequestFetch, refreshNuxtData } from '#imports';
import { ref, computed, toValue, onScopeDispose, type MaybeRefOrGetter } from 'vue';
import type { FougereError } from '@fougere/core/contract';
import {
  FacadeOperation,
  mountedReads,
  ResultPage,
  type CallInput,
  type Answer,
  type Refused,
  type FacadeName,
  type Rows,
  type Fetcher,
} from '@fougere/app/client';

export type { CallInput };

export async function useQuery<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
  input?: MaybeRefOrGetter<CallInput | undefined>,
  opts?: { immediate?: boolean },
) {
  type Answered = Answer<Handler, Op>;
  const operation = new FacadeOperation(facade, op);
  const key = operation.key(toValue(input));
  const fetcher = useRequestFetch() as Fetcher;

  if (import.meta.client) {
    onScopeDispose(mountedReads.add(operation.address, { key }));
  }

  const { data, pending, error, refresh } = await useAsyncData(
    key,
    () => operation.send(fetcher, toValue(input)),
    {
      default: () => null,
      ...(input === undefined ? {} : { watch: [() => toValue(input)] }),
      ...(opts?.immediate === false ? { immediate: false } : {}),
    },
  );

  const page = computed(() => new ResultPage<Rows<Answered>>(data.value));
  const items = computed(() => page.value.items);
  const total = computed(() => page.value.total);
  const hasMore = computed(() => page.value.hasMore);

  return {
    data,
    items,
    total,
    hasMore,
    loading: pending,
    error,
    refresh: refresh as () => Promise<void>,
  };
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
  const error = ref<FougereError<Refused<Address, Op>> | null>(null);

  async function execute(input?: CallInput): Promise<Answered | null> {
    loading.value = true;
    error.value = null;
    try {
      const answer = await operation.send(fetcher, input);
      const keys = mountedReads.keysOf(operation.address);
      if (keys.length) await refreshNuxtData(keys);

      return answer;
    } catch (err) {
      error.value = err as FougereError<Refused<Address, Op>>;

      return null;
    } finally {
      loading.value = false;
    }
  }

  return { execute, loading, error };
}
