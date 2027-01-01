import type { DispatchTransition } from './DispatchTransition.js';
import type { DispatchObserver } from './DispatchObserver.js';
import type { DoorTransition } from './DoorTransition.js';
import type { DoorRequest } from '../wire/DoorRequest.js';

/** Publishes dispatch transitions without participating in dispatch decisions. */
export class DispatchLifecycle {
  private readonly observers: DispatchObserver[];

  constructor(
    observers: readonly DispatchObserver[] = [],
    private readonly diagnose: (
      error: unknown,
      transition: DispatchTransition | DoorTransition,
    ) => void = () => {},
    /** The request at a door the code runs within, read off the async context. */
    readonly request: () => DoorRequest | undefined = () => undefined,
  ) {
    this.observers = [...observers];
  }

  /** Subscribe after the dispatcher was built, and get the unsubscription back. */
  add(observer: DispatchObserver): () => void {
    this.observers.push(observer);

    return () => {
      const index = this.observers.indexOf(observer);
      if (index !== -1) this.observers.splice(index, 1);
    };
  }

  /** Read at each call, since `add` may subscribe while the app runs: a transition nobody reads is not built. */
  observed(): boolean {
    return this.observers.length > 0;
  }

  publish(transition: DispatchTransition | DoorTransition): void {
    for (const observer of this.observers) {
      try {
        observer(transition);
      } catch (error) {
        try {
          this.diagnose(error, transition);
        } catch {}
      }
    }
  }
}
