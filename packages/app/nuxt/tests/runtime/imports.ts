import { computed, reactive } from 'vue';
import { createError as createH3Error } from 'h3';

interface Kept {
  data: unknown;
  error: Error | undefined;
  pending: boolean;
}

/** The request a page renders for and what Nuxt keeps of its reads, as a test sets them. */
export const page = {
  user: undefined as Record<string, unknown> | undefined,
  answers: {} as Record<string, unknown>,
  calls: [] as string[],
  state: new Map<string, unknown>(),
  kept: reactive(new Map<string, Kept>()),
  status: 200,
};

export const defineNuxtPlugin = <Plugin>(plugin: Plugin): Plugin => plugin;

export const useRequestEvent = () => ({ context: { user: page.user } });

export const useRequestFetch =
  () =>
  async (
    _url: string,
    { body }: { body: { id: number; method: string; params: unknown } },
  ) => {
    page.calls.push(body.method);
    const answer = page.answers[body.method];
    const result =
      typeof answer === 'function'
        ? (answer as (params: unknown) => unknown)(body.params)
        : answer;

    return result instanceof Error
      ? {
          jsonrpc: '2.0',
          id: body.id,
          error: { code: -32000, message: result.message, data: result },
        }
      : { jsonrpc: '2.0', id: body.id, result };
  };

export const useState = (key: string, first: () => unknown) =>
  page.state.set(key, first());

export const createError = createH3Error;

export const setResponseStatus = (_event: unknown, status: number): void => {
  page.status = status;
};

export const refreshNuxtData = async (): Promise<void> => undefined;

/** One entry per key, shared by whoever asks it, which is all a read stands on. */
export function useAsyncData(key: () => string, read: () => Promise<unknown>) {
  const now = computed(() => page.kept.get(key()));
  const refresh = async (): Promise<void> => {
    const asked = key();
    page.kept.set(asked, { data: null, error: undefined, pending: true });
    await read().then(
      (data) => page.kept.set(asked, { data, error: undefined, pending: false }),
      (error: Error) => page.kept.set(asked, { data: null, error, pending: false }),
    );
  };
  const view = {
    data: computed(() => now.value?.data ?? null),
    error: computed(() => now.value?.error),
    pending: computed(() => now.value?.pending ?? false),
    refresh,
  };

  return Object.assign(
    refresh().then(() => view),
    view,
  );
}
