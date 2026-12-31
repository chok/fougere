import { SchemaError } from '../SchemaError.js';
import { isObject } from './utils.js';

/** The options as given, empty when there are none; anything but an object is refused. */
export function optionsOf<Options extends object>(options: Options | undefined): Partial<Options> {
  if (options === undefined) return {};
  if (!isObject(options)) throw new SchemaError('Options must go in an object, like { max: 200 }', { received: options });

  return options;
}
