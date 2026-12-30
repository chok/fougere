import { primitive } from '../primitive.js';

/** A `Date` in the code, a text in JSON. */
export const date = primitive<Date>()('date', { type: 'string', format: 'date-time' }, {});
