/** The request a page renders for, as a test sets it. */
export const page = {
  user: undefined as Record<string, unknown> | undefined,
  answers: {} as Record<string, unknown>,
  calls: [] as string[],
  state: new Map<string, unknown>(),
};

export const defineNuxtPlugin = <Plugin>(plugin: Plugin): Plugin => plugin;

export const useRequestEvent = () => ({ context: { user: page.user } });

export const useRequestFetch = () => async (_url: string, { body }: { body: { id: number; method: string } }) => {
  page.calls.push(body.method);

  return { jsonrpc: '2.0', id: body.id, result: page.answers[body.method] };
};

export const useState = (key: string, first: () => unknown) => page.state.set(key, first());
