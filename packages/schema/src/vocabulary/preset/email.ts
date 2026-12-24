import { text, type TextOptions } from '../primitive/text.js';
import type { Word } from '../../field/Word.js';

/** `email({ max: 120 })` → `{ type: 'string', format: 'email', maxLength: 120 }` */
export const email: Word<string, Omit<TextOptions, 'format' | 'default' | 'description'>> = (opts?: Omit<TextOptions, 'format'>) => text({ ...opts, format: 'email' }) as any;
