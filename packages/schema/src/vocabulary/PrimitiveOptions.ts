import { Format, type Accepted } from '../lib/Format.js';
import type { JsonSchema } from '../lib/JsonSchema.js';
import { isObject } from '../lib/utils.js';
import { dotted } from '../lib/ValidationResult.js';
import { SchemaError } from '../SchemaError.js';
import { JsonSchemaValidator } from '../validator/JsonSchemaValidator.js';

type Keys = Readonly<Record<string, Format<unknown>>>;

export type OptionsIn<TKeys extends Record<string, Format<any>>> = { [K in keyof TKeys]?: Accepted<TKeys[K]> };

export class PrimitiveOptions {
  static readonly DESCRIPTION: Keys = { description: Format.text };

  static readonly SHARED: Keys = { ...PrimitiveOptions.DESCRIPTION, default: Format.anything };

  private readonly format: Format<unknown>;

  constructor(private readonly name: string, keys: Keys = {}, shared = PrimitiveOptions.SHARED) {
    this.format = Object.entries({ ...shared, ...keys })
      .reduce((format, [key, value]) => format.key(key, value), Format.of(`vocabulary/${name}`))
      .closed();
  }

  check(options: unknown): void {
    if (options === undefined) return;
    if (!isObject(options)) throw new SchemaError('Options must go in an object, like { max: 200 }', { received: options });

    const refusal = JsonSchemaValidator.of(this.format.schema as JsonSchema).refusalOf(options, [`${this.name}()`]);
    if (refusal) throw new SchemaError(`${dotted(refusal.path)}: ${refusal.message}`);

    const { min, max } = options as { min?: number; max?: number };
    if (min !== undefined && max !== undefined && min > max) throw new SchemaError(`${this.name}(): min ${min} is above max ${max}, so it admits nothing.`);
  }
}
