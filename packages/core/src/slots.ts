import { ambient as realized } from '#ambient';
import type { Ambient } from './boot/ambient-port.js';
import type { DoorRequest } from './wire/DoorRequest.js';
import type { Storage } from './storage/Storage.js';

/** The context this runtime realizes — published under its port, since `#ambient` resolves only inside core. */
export const ambient: Ambient = realized;

/** The operation the code runs inside — `blog:PostHandler.publish` — what a log line says it was written during. */
export const operation = ambient.slot<string>('operation');

/** The request at a door every call it makes answers within. */
export const request = ambient.slot<DoorRequest>('request');

/** The `Transaction` running now: its key, and the rows it writes an entity with. */
export interface OpenFrame {
  key: string;
  rowsOf(entity: string): Storage | undefined;
}

/** The `Transaction` the code runs inside — no write may land outside what its `run()` hands. */
export const frame = ambient.slot<OpenFrame>('frame');

/** Refuses, inside a `Transaction`, what it could not take back. */
export function refuseInFrame(what: string, instead = 'Do it after run() returns.'): void {
  const open = frame.current();
  if (open) throw new Error(`${what} inside ${open.key}, which could not take it back. ${instead}`);
}
