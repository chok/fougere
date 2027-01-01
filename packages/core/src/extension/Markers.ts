import { Registry } from '@fougere/registry';
import { event } from '../module/event/markers.js';
import { state } from '../module/state/marker.js';
import type { Marker } from '../wire/Marker.js';
import {
  create,
  invocationContext,
  listOptions,
  page,
  primary,
  update,
} from './requestMarkers.js';

/** What each type of a signature means to core, by the name it is written with. */
export const Markers = new Registry<Marker>(
  'marker',
  'call Markers.register(name, marker)',
  [
    ['Create', create],
    ['Update', update],
    ['Primary', primary],
    ['ListOptions', listOptions],
    ['Page', page],
    ['ListResult', page],
    ['State', state],
    ['InvocationContext', invocationContext],
    ['Event', event],
  ],
);
