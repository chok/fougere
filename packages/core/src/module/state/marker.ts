import type { Marker } from '../../wire/Marker.js';
import { State } from '../../wire/State.js';
import { request } from '../../slots.js';

/** `state: State` — the caller's state, through the request the call answers within. */
export const state: Marker = { value: () => new State(request.current()) };
