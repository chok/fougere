import { StringFormats } from '@fougere/schema';

export const shelfmark = StringFormats.register('shelfmark', (value) => value.length > 0);
