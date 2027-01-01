import type { Schema } from '@cfworker/json-schema';
import type { JSONSchema7TypeName } from 'json-schema';
import type { StringFormat } from './StringFormat.js';
import type { ShapeType } from './ShapeType.js';
import { isArrayOf } from '../../lib/utils.js';

type Exhaustive<All, Listed extends All> = [Exclude<All, Listed>] extends [never]
  ? Listed
  : never;

type Nullably<T extends string> = T | readonly [T, 'null'];

export type Judged = keyof {
  [K in keyof Schema as string extends K
    ? never
    : K extends `__${string}`
      ? never
      : K]: true;
};

interface Narrowed {
  type: Nullably<
    Exhaustive<Exclude<JSONSchema7TypeName, 'null'>, (typeof SHAPE_TYPES)[number]>
  >;
  items?: Shape;
  prefixItems?: readonly Shape[];
  enum?: readonly (string | number | null)[];
  const?: string | number;
  format?: StringFormat;
  required?: readonly string[];
  properties?: Record<string, unknown>;
  additionalProperties?: boolean | Shape;
  propertyNames?: Shape;
  title?: string;
  description?: string;
  deprecated?: boolean;
  examples?: readonly unknown[];
}

export type Shape = Omit<Pick<Schema, Judged>, keyof Narrowed> & Narrowed;

export type NullableShape = Shape & {
  type: readonly [Exclude<Shape['type'], readonly unknown[]>, 'null'];
};

export const SHAPE_TYPES = [
  'string',
  'number',
  'integer',
  'boolean',
  'array',
  'object',
] as const;

type BaseShape = Shape extends infer Each
  ? Each extends { type: infer Type }
    ? Omit<Each, 'type'> & {
        type: Type extends readonly [infer One, 'null'] ? One : Type;
      }
    : never
  : never;

interface ShapeParts {
  base?: BaseShape;
  nullable: boolean;
}

/**
 * Reads the shape of a field.
 * Ex: `Shapes.typeOf(field.shape)`.
 */
export class Shapes {
  private static readonly cache = new WeakMap<object, ShapeParts>();
  private static readonly none: ShapeParts = { base: undefined, nullable: false };

  static patterns(shape: unknown): string[] {
    const found: string[] = [];
    Shapes.collectPatterns(shape, found);

    return found;
  }

  private static collectPatterns(value: unknown, found: string[]): void {
    if (Array.isArray(value)) {
      for (const member of value) Shapes.collectPatterns(member, found);

      return;
    }
    if (typeof value !== 'object' || value === null) return;

    if ('pattern' in value && typeof value.pattern === 'string')
      found.push(value.pattern);

    for (const member of Object.values(value)) Shapes.collectPatterns(member, found);
  }

  private static readonly BOUNDS = [
    ['minLength', 'maxLength'],
    ['minimum', 'maximum'],
    ['minItems', 'maxItems'],
  ] as const;

  /** Ex: `minLength 120 is above maxLength 1, so nothing fits`. */
  static crossedBounds(shape: Shape): string | undefined {
    const crossed = this.BOUNDS.find(
      ([min, max]) => Number(shape[min]) > Number(shape[max]),
    );

    return (
      crossed &&
      `${crossed.map((bound) => `${bound} ${shape[bound]}`).join(' is above ')}, so nothing fits`
    );
  }

  static choice(values: readonly unknown[]): Shape | undefined {
    if (values.length === 0) return undefined;
    if (isArrayOf(values, (value) => typeof value === 'string'))
      return { type: 'string', enum: values };
    if (isArrayOf(values, (value) => typeof value === 'number'))
      return {
        type: values.every(Number.isInteger) ? 'integer' : 'number',
        enum: values,
      };

    return undefined;
  }

  static nullable(shape: Shape): NullableShape {
    const { type, enum: choice } = shape;

    return {
      ...shape,
      type: [typeof type === 'string' ? type : type[0], 'null'],
      ...(choice && { enum: choice.includes(null) ? choice : [...choice, null] }),
    };
  }

  static typesOf(shape: { type?: string | readonly string[] }): readonly string[] {
    if (shape.type === undefined) return [];

    return typeof shape.type === 'string' ? [shape.type] : shape.type;
  }

  private static partsOf(shape?: Shape): ShapeParts {
    if (!shape) return this.none;
    let parts = this.cache.get(shape);
    if (!parts) {
      if (Array.isArray(shape.type)) {
        const baseType = shape.type.find((t) => t !== 'null');
        const base = { ...shape, type: baseType };
        if ('enum' in base && base.enum) {
          base.enum = base.enum.filter((v) => v !== null);
        }
        parts = { base, nullable: true };
      } else {
        parts = { base: shape as BaseShape, nullable: false };
      }
      this.cache.set(shape, parts);
    }

    return parts;
  }

  static isNullable(shape?: Shape): boolean {
    return this.partsOf(shape).nullable;
  }

  static withoutNull(shape?: Shape): BaseShape | undefined {
    return this.partsOf(shape).base;
  }

  static fromText(shape: Shape | undefined, value: unknown): unknown {
    const type = this.withoutNull(shape)?.type;
    if (typeof value !== 'string' || value.trim() === '') return value;

    if (type === 'number' || type === 'integer') {
      const number = Number(value);

      return Number.isFinite(number) ? number : value;
    }
    if (type === 'boolean') return Shapes.BOOLEANS[value] ?? value;
    if (type === 'object' || type === 'array') return Shapes.json(value);

    return value;
  }

  static fromQuery(shape: Shape | undefined, value: unknown): unknown {
    const base = this.withoutNull(shape);
    const read = this.fromText(shape, value);
    if (base?.type !== 'array' || read === undefined) return read;

    return (Array.isArray(read) ? read : [read]).map((one) =>
      this.fromText(base.items, one),
    );
  }

  private static readonly BOOLEANS: Readonly<Record<string, boolean>> = {
    true: true,
    false: false,
    1: true,
    0: false,
  };

  private static json(text: string): unknown {
    try {
      return JSON.parse(text);
    } catch {
      return text;
    }
  }

  static typeOf(shape?: Shape): ShapeType | undefined {
    const base = this.withoutNull(shape);
    if (!base) return undefined;
    if (base.type !== 'string') return base.type;
    if (base.format === 'date-time') return 'date';

    return base.enum?.length ? 'choice' : 'text';
  }
}
