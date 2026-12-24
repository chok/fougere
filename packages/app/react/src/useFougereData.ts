'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  type Refused,
  type FacadeName,
  type Rows,
} from '@fougere/app/client';

export function useQuery<
  Handler,
  Address extends string,
  Op extends ReadOf<Handler, Address>,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
  input?: CallInputOf<Handler, Address, Op>,
  opts?: { immediate?: boolean },
) {
  type Answered = Answer<Handler, Op>;
  const operation = new FacadeOperation(facade, op);
  const { address } = operation;
  const key = operation.key(input);
  const immediate = opts?.immediate !== false;

  const [data, setData] = useState<Answered | null>(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState<FougereError<Refused<Address, Op>> | null>(null);

  const latest = useRef(new LatestRequest());

  const refresh = useCallback(async (): Promise<void> => {
    const isLatest = latest.current.start();
    setLoading(true);
    setError(null);
    try {
      const answer = await operation.send(fetcher, input);
      if (isLatest()) setData(answer);
    } catch (err) {
      if (!isLatest()) return;
      setData(null);
      setError(err as FougereError<Refused<Address, Op>>);
    } finally {
      if (isLatest()) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const unmount = mountedReads.add(address, { key: () => key, refresh: () => void refresh() });
    if (immediate) void refresh();

    return unmount;
  }, [address, key, immediate, refresh]);

  const { items, total, hasMore } = new ResultPage<Rows<Answered>>(data);

  return {
    data,
    items,
    total,
    hasMore,
    loading,
    error,
    refresh,
  };
}

export function useCommand<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
>(facade: FacadeName<Handler, Address>, op: Op) {
  type Answered = Answer<Handler, Op>;
  const operation = new FacadeOperation(facade, op);
  const { address } = operation;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<FougereError<Refused<Address, Op>> | null>(null);

  const execute = useCallback(
    async (input?: CallInputOf<Handler, Address, Op>): Promise<Answered | null> => {
      setLoading(true);
      setError(null);
      try {
        const answer = await operation.send(fetcher, input);
        mountedReads.refresh(address);

        return answer;
      } catch (err) {
        setError(err as FougereError<Refused<Address, Op>>);

        return null;
      } finally {
        setLoading(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [address, op],
  );

  return { execute, loading, error };
}
