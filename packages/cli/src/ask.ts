import { createAppRunner, type App } from '@fougere/core';

/** Calls an operation with what was typed, less the flags that only say how to print its answer, `--json` for one. */
export async function ask<T>(app: App, address: string, typed: Record<string, unknown>, op = 'execute'): Promise<T> {
  const taken = app.operationsFor(address)?.get(op)?.input?.getFields() ?? {};
  const flags = (await app.schemaFor(address)).getFields();
  const input = Object.fromEntries(Object.entries(typed).filter(([name]) => name in taken || !(name in flags)));

  return await createAppRunner(app)({ address, op }, { params: {}, query: {}, input, state: {} }) as T;
}
