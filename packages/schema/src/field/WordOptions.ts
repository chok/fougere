import { Format } from '../lib/Format.js';
import type { JsonSchema } from '../lib/JsonSchema.js';
import { isObject } from '../lib/utils.js';
import { dotted } from '../lib/ValidationResult.js';
import { SchemaError } from '../SchemaError.js';
import { JsonSchemaValidator } from '../validator/JsonSchemaValidator.js';

type Keys = Readonly<Record<string, Format<unknown>>>;

/** The options one word takes, `{ min, max }` of `list()`: any other key is refused, under the word's name. */
export class WordOptions {
  /** What a word that shapes no value takes — a relation, a stamp: the sentence and nothing else. */
  static readonly DESCRIPTION: Keys = { description: Format.text };

  /** What a word that shapes a value takes: the sentence, and the value a row is born with. */
  static readonly SHARED: Keys = { ...WordOptions.DESCRIPTION, default: Format.anything };

  private readonly format: Format<unknown>;

  constructor(private readonly word: string, keys: Keys = {}, shared = WordOptions.SHARED) {
    this.format = Object.entries({ ...shared, ...keys })
      .reduce((format, [name, value]) => format.key(name, value), Format.of(`vocabulary/${word}`))
      .closed();
  }

  /** Judges what a word was given — `text(42)` and `text({ minn: 1 })` alike. */
  check(options: unknown): void {
    if (options === undefined) return;
    if (!isObject(options)) throw new SchemaError('Options must go in an object, like { max: 200 }', { received: options });

    const refusal = JsonSchemaValidator.of(this.format.schema as JsonSchema).refusalOf(options, [`${this.word}()`]);
    if (refusal) throw new SchemaError(`${dotted(refusal.path)}: ${refusal.message}`);

    const { min, max } = options as { min?: number; max?: number };
    if (min !== undefined && max !== undefined && min > max) throw new SchemaError(`${this.word}(): min ${min} is above max ${max}, so it admits nothing.`);
  }
}
