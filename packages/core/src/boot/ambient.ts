import { nodeBuiltin } from '../nodeBuiltin.js';
import { ambientOver, type AsyncContext } from './ambient.over.js';
import { ambient as queued } from './ambient.queue.js';

const hooks = nodeBuiltin<{ AsyncLocalStorage?: AsyncContext }>('node:async_hooks');

/** The async context this runtime hands over, and the queue where it hands none. */
export const ambient = hooks?.AsyncLocalStorage ? ambientOver(hooks.AsyncLocalStorage) : queued;
