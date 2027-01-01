import { ValidationFailedError } from '@fougere/error';
import { FieldValueValidator, dotted, json, type Entity, type Field } from '@fougere/schema';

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

  const parsed = new FieldValueValidator(reader).parse(value);
  if ('value' in parsed) return parsed.value;

  throw new ValidationFailedError(
    `${collector.constructor.name}: ${parsed.path?.length ? `${dotted(parsed.path)}: ` : ''}${parsed.message}`,
  );
}
