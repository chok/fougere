import { Runtime } from '../Runtime.js';
import { ambientOver, type AsyncContext } from './ambient.over.js';
import { ambient as none } from './ambient.none.js';

const hooks = Runtime.builtin<{ AsyncLocalStorage?: AsyncContext }>('node:async_hooks');

/** The async context this runtime hands over, and the queue where it hands none. */
export const ambient = hooks?.AsyncLocalStorage
  ? ambientOver(hooks.AsyncLocalStorage)
  : none;
