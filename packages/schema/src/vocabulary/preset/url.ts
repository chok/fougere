import { text, type TextOptions } from '../primitive/text.js';
import type { Word } from '../../field/Word.js';

/** `url({ max: 120 })` → `{ type: 'string', format: 'uri', maxLength: 120 }` */
export const url: Word<string, Omit<TextOptions, 'format' | 'default' | 'description'>> = (opts?: Omit<TextOptions, 'format'>) => text({ ...opts, format: 'uri' }) as any;
