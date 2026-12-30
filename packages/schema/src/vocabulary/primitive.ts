import type { Shape } from '../axis/shape/Shape.js';
import type { Accepted, Format } from '../lib/Format.js';
import { PrimitiveOptions } from './PrimitiveOptions.js';
import { Field, type Described, type Shared } from '../field/Field.js';

export type PrimitiveOption = readonly [keyword: string, format: Format<any>, write?: (value: any) => unknown];

export type OptionsOf<Table extends Record<string, PrimitiveOption>> = { [K in keyof Table]?: Accepted<Table[K][1]> };

export type OptionsIn<Keys extends Record<string, Format<any>>> = { [K in keyof Keys]?: Accepted<Keys[K]> };

export interface Primitive<T, Options> {
  (opts: Options & Described & { default: T }): Field<T, 'filled'>;
  (opts?: Options & Shared<T>): Field<T>;
}

export function primitive<T>() {
  return <Table extends Record<string, PrimitiveOption>>(name: string, base: Shape, table: Table): Primitive<T, OptionsOf<Table>> => {
    const options = new PrimitiveOptions(name, Object.fromEntries(Object.entries(table).map(([key, [, format]]) => [key, format])));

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
