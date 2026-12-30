import { text, type TextOptions } from '../primitive/text.js';
import type { Primitive } from '../primitive.js';

/** `email({ max: 120 })` → `{ type: 'string', format: 'email', maxLength: 120 }` */
export const email: Primitive<string, Omit<TextOptions, 'format' | 'default' | 'description'>> = (opts?: Omit<TextOptions, 'format'>) => text({ ...opts, format: 'email' }) as any;
