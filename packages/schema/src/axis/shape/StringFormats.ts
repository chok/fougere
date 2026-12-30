import { Registry } from '@fougere/registry';
import type { FormatPredicate } from './FormatPredicate.js';

/**
 * The text formats a project adds.
 * Ex: `StringFormats.term('slug', (text) => /^[a-z-]+$/.test(text))`, then `text({ format: 'slug' })`.
 */
export const StringFormats = new Registry<FormatPredicate>('format');
