'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { FougereError } from '@fougere/core/contract';
import {
  asFougereError,
  callOf,
  addressOf,
  invocationOf,
  itemsOf,
  LatestRequest,
  mountedKeys,
  pageOf,
  queryKeyOf,
  sendCall,
  trackQuery,
  type CallInput,
  type Answer,
  type Refused,
  type FacadeName,
  type Rows,
} from '@fougere/app/client';
import { fetcher, onRefetch, revalidate } from './transport.js';

export function useQuery<
  Handler,
  Address extends string,
  Op extends keyof Handler & string,
>(
  facade: FacadeName<Handler, Address>,
  op: Op,
  input?: CallInput,
  opts?: { immediate?: boolean },
) {
  type Answered = Answer<Handler, Op>;
  const entityKey = addressOf(facade);
  const key = queryKeyOf(entityKey, op, input);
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
      const answer = (await sendCall(fetcher, callOf(facade, op), invocationOf(input))) as Answered;
      if (isLatest()) setData(answer);
    } catch (err) {
      if (isLatest()) setError(asFougereError(err, entityKey, op) as FougereError<Refused<Address, Op>>);
    } finally {
      if (isLatest()) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    const untrack = trackQuery(entityKey, key);
    const off = onRefetch(key, () => void refresh());
    if (immediate) void refresh();

    return () => {
      untrack();
      off();
    };
  }, [entityKey, key, immediate, refresh]);

  return {
    data,
    items: itemsOf<Rows<Answered>>(data),
    total: pageOf(data).total,
    hasMore: pageOf(data).hasMore,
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
  const entityKey = addressOf(facade);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<FougereError<Refused<Address, Op>> | null>(null);

  const execute = useCallback(
    async (input?: CallInput): Promise<Answered | null> => {
      setLoading(true);
      setError(null);
      try {
        const result = (await sendCall(fetcher, callOf(facade, op), invocationOf(input))) as Answered;
        revalidate(mountedKeys(entityKey));

        return result;
      } catch (err) {
        const failure = asFougereError(err, entityKey, op) as FougereError<Refused<Address, Op>>;
        setError(failure);

        return null;
      } finally {
        setLoading(false);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    },
    [entityKey, op],
  );

  return { execute, loading, error };
}
