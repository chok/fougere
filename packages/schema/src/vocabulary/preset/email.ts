import { text, type TextOptions } from '../primitive/text.js';
import type { Primitive } from '../primitive.js';

/** Ex: `email({ max: 120 })`. */
export const email: Primitive<string, Omit<TextOptions, 'format' | 'default' | 'description'>> = (opts?: Omit<TextOptions, 'format'>) => text({ ...opts, format: 'email' }) as any;
