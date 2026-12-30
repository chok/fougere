import type { Shape } from '../axis/shape/Shape.js';
import type { Accepted, Format } from '../lib/Format.js';
import { WordOptions } from './WordOptions.js';
import { Field, type Described, type Shared } from '../field/Field.js';

/** One option of a word: the JSON Schema keyword it writes, the format of its value, and how it writes it. */
export type WordOption = readonly [keyword: string, format: Format<any>, write?: (value: any) => unknown];

/** What a word admits, read off its table — the type is never written beside it. */
export type OptionsOf<Table extends Record<string, WordOption>> = { [K in keyof Table]?: Accepted<Table[K][1]> };

/** The same, for a word whose keys write no keyword — read off the formats of its keys. */
export type OptionsIn<Keys extends Record<string, Format<any>>> = { [K in keyof Keys]?: Accepted<Keys[K]> };

/** A word that shapes a value, its options written in full so an editor proposes them; a `default` fills the field for whoever creates a row. */
export interface Primitive<T, Options> {
  (opts: Options & Described & { default: T }): Field<T, 'filled'>;
  (opts?: Options & Shared<T>): Field<T>;
}

/**
 * Declares a word as a table: its base shape, and the keyword each option writes.
 * Ex: `primitive<string>()('text', { type: 'string' }, { max: ['maxLength', Format.count] })`.
 */
export function primitive<T>() {
  return <Table extends Record<string, WordOption>>(name: string, base: Shape, table: Table): Primitive<T, OptionsOf<Table>> => {
    const options = new WordOptions(name, Object.fromEntries(Object.entries(table).map(([key, [, format]]) => [key, format])));

    return (opts?: OptionsOf<Table> & Shared<T>): Field<T, any> => {
      options.check(opts);

      const keywords = Object.entries(table)
        .filter(([key]) => opts?.[key as keyof typeof opts] !== undefined)
        .map(([key, [keyword, , write]]) => {
          const value = opts![key as keyof typeof opts];

          return [keyword, write ? write(value) : value] as const;
        });

      return new Field<T>({ shape: { ...base, ...Object.fromEntries(keywords) } as Shape }).setShared(opts);
    };
  };
}
