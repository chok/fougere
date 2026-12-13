import { StringFormats } from '@fougere/schema';

export const shelfmark = StringFormats.term('shelfmark', (value) => value.length > 0);
