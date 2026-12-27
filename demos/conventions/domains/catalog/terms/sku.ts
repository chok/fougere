import { StringFormats } from '@fougere/schema';

export const sku = StringFormats.register('sku', (value) => /^[a-z]+-\d+$/.test(value));
