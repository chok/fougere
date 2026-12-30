import { primitive } from '../primitive.js';

/** A `Date` in code, an ISO string on the wire. */
export const date = primitive<Date>()('date', { type: 'string', format: 'date-time' }, {});
