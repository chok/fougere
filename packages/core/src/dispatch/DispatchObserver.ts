import type { DispatchTransition } from './DispatchTransition.js';
import type { DoorTransition } from './DoorTransition.js';

/** Sees every call, and every request at a door that the calls were made within. */
export type DispatchObserver = (transition: DispatchTransition | DoorTransition) => void;
