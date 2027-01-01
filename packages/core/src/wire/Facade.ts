import type { Crossed } from './Answer.js';

/** The facade in front of a handler: it takes what the handler takes, and always answers a promise, a storage's list being a page. */
export type Facade<T> = {
  [K in keyof T]: T[K] extends (...args: infer A) => infer R
    ? (...args: A) => Promise<Crossed<Awaited<R>>>
    : never;
};
