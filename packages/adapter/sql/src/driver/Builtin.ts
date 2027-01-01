import { BootError, Runtime } from '@fougere/core';

/** A Node builtin, read when an engine opens rather than when this module loads. */
export function builtin<Module>(id: string, engine: string): Module {
  const found = Runtime.builtin<Module>(id);
  if (found) return found;

  throw new BootError({
    code: 'runtime-without-builtin',
    subject: engine,
    message: `The ${engine} database needs '${id}', which this runtime does not have.`,
  });
}
