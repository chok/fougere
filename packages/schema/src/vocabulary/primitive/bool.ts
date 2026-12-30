import { primitive } from '../primitive.js';

/** Ex: `bool({ default: false })`. */
export const bool = primitive<boolean>()('bool', { type: 'boolean' }, {});
