import type { Crossed } from './Answer.js';
import { Key } from './Key.js';
import { lowerFirst } from '@fougere/schema';

/** The facade in front of a handler: it takes what the handler takes, and always answers a promise, a storage's list being a page. */
export type Facade<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => infer R
    ? (...args: A) => Promise<Crossed<Awaited<R>>>
    : never;
};

/**
 * The address a handler answers at, read off its class name or its facade key.
 * Ex: `PostHandler` → `post`.
 */
export function addressOf(name: string): string {
  const handler = new Key(name).handler() ?? name;

  return lowerFirst(handler.endsWith(Key.HANDLER) ? handler.slice(0, -Key.HANDLER.length) : handler);
}
