import type { Marker } from '../../wire/Marker.js';

export const fact: Marker = { request: (announced) => ({ body: announced! }), listens: true };
