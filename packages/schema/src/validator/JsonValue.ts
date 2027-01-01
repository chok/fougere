import { isObject } from '../lib/utils.js';

export class JsonValue {
  readonly value: unknown;

  constructor(value: unknown) {
    this.value = JsonValue.withoutUndefined(value);
  }

  behaviour(): { path: readonly string[]; value: unknown } {
    return JsonValue.behaviourIn(this.value, []) ?? { path: [], value: this.value };
  }

  private static withoutUndefined(value: unknown): unknown {
    if (Array.isArray(value))
      return value.map((item) => JsonValue.withoutUndefined(item));
    if (!isObject(value)) return value;

    return Object.fromEntries(
      Object.entries(value)
        .filter(([, member]) => member !== undefined)
        .map(([key, member]) => [key, JsonValue.withoutUndefined(member)]),
    );
  }

  private static behaviourIn(
    value: unknown,
    path: readonly string[],
  ): { path: readonly string[]; value: unknown } | undefined {
    if (['function', 'symbol', 'bigint'].includes(typeof value)) return { path, value };
    const members = Array.isArray(value) || isObject(value) ? Object.entries(value) : [];

    return members.flatMap(
      ([key, member]) => JsonValue.behaviourIn(member, [...path, key]) ?? [],
    )[0];
  }
}
