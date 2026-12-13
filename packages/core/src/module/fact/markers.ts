import type { Marker } from '../../wire/Marker.js';

export const fact: Marker = { request: (announced) => ({ body: announced! }), listens: true };

export const pipe: Marker = { ...fact, answer: (announced) => ({ schema: announced!, cardinality: 'one' }) };
