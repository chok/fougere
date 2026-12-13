import { FieldValueValidator, dotted, json, type Entity, type Field } from '@fougere/schema';
import { ErrorCode } from '../../wire/ErrorCode.js';
import { FougereError } from '../../wire/FougereError.js';

const readers = new WeakMap<object, Field>();

/** What a collector answered, rebuilt by the entity it collects; a class that is no entity is handed as it is. */
export function collectedAs(collected: unknown, value: unknown, collector: object): unknown {
  const target = collected as Entity | undefined;
  if (value === null || value === undefined || typeof target?.getFields !== 'function') return value;

  let reader = readers.get(target);
  if (!reader) {
    reader = json(target);
    readers.set(target, reader);
  }

  const parsed = FieldValueValidator.of(reader).parse(value);
  if ('value' in parsed) return parsed.value;

  throw new FougereError({
    code: ErrorCode.VALIDATION_FAILED,
    message: `${collector.constructor.name}: ${parsed.path?.length ? `${dotted(parsed.path)}: ` : ''}${parsed.message}`,
  });
}
