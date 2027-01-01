import type { Marker } from '../../wire/Marker.js';

export const event: Marker = {
  request: (announced) => ({ body: announced! }),
  listens: true,
};
