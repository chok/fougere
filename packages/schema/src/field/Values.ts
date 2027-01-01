import type { ValueOf } from './Field.js';
import type { Fields } from './Fields.js';

export declare const FIELDS: unique symbol;

export type Values<TFields extends Fields> = {
  [K in keyof TFields]: ValueOf<TFields[K]>;
};

export type Row<TFields extends Fields> = Values<TFields> & {
  [FIELDS]?(fields: TFields): void;
};
