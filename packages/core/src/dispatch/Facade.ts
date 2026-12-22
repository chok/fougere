import type { AppMiddleware } from '../wire/AppMiddleware.js';
import type { EffectiveOperation } from '../operation/EffectiveOperation.js';
import type { HandlerEntry } from '../descriptor/HandlerEntry.js';
import type { StateShape } from '../wire/StateShape.js';
import type { OwnLoggers } from '../builtin/OwnLoggers.js';
import type { EntityLookup } from './EntityLookup.js';
import type { Presentation } from './Presentation.js';

/** What boot resolved around one handler, beyond the handler and the scope it resolves in. */
export interface Facade {
  /** The container key this facade answers under. */
  key: string;
  /** The frond this facade belongs to — travels on every OperationContext. */
  frond: string;
  /** Handlers in the owning frond, used to realize a resolved implementation override. */
  handlers: readonly HandlerEntry[];
  /** The canonical operation table resolved before boot performs any side effect. */
  operations: Map<string, EffectiveOperation>;
  /** Where a parameter typed `Post['title']` finds the rules of `title`. */
  entities: EntityLookup;
  /** What completes an answer before the view projects it — absent when no class presents the entity. */
  presentation?: Presentation;
  /** The middlewares that apply to this address, read at call time and never at boot. */
  middlewares: () => AppMiddleware[];
  /** An entity of this app that keeps a field from its callers, absent when none does. */
  hiding?: string;
  /** What a call's `state` may hold in this process. */
  state: StateShape;
  /** Runs the handler as the operation a line written inside it names. */
  enterOperation: <R>(label: string, fn: () => Promise<R>) => Promise<R>;
  /** The handler's deps, its `Logger` named after it. */
  ownLoggers: OwnLoggers;
}
