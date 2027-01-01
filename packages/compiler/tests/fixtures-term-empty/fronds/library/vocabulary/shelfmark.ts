import { StringFormats } from '@fougere/schema';

export const shelfmark = StringFormats.register(
  'emptyShelfmark',
  (value) => value.length > 0,
);
