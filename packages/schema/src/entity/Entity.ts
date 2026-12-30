import type { SchemaView } from '../SchemaView.js';

/** Any entity class. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a row of any shape
export type Entity = SchemaView & (abstract new (...args: any[]) => any);
