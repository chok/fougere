import { text, type TextOptions } from '../primitive/text.js';
import type { Primitive } from '../primitive.js';

/** `url({ max: 120 })` → `{ type: 'string', format: 'uri', maxLength: 120 }` */
export const url: Primitive<string, Omit<TextOptions, 'format' | 'default' | 'description'>> = (opts?: Omit<TextOptions, 'format'>) => text({ ...opts, format: 'uri' }) as any;
