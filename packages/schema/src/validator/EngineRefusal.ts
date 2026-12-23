import type { OutputUnit } from '@cfworker/json-schema';
import type { ValidationError } from '../lib/ValidationError.js';

/** One refusal of the JSON Schema engine, read in the words of whoever wrote the value. */
export class EngineRefusal {
  /** Where the value was refused, `['city', 'zip']` for `#/city/zip`. */
  readonly path: readonly string[];

  constructor(private readonly unit: OutputUnit) {
    this.path = EngineRefusal.pathOf(unit.instanceLocation);
  }

  /** Whether it says why, where the engine also reports each schema that only led there. */
  get isReason(): boolean {
    return this.unit.keyword !== 'false';
  }

  /** The key of the value it is about, empty for the value as a whole. */
  get key(): string {
    return this.path[0] ?? '';
  }

  /** The one refused furthest inside the value, the last of them when several are as far. */
  static deepest(refusals: readonly EngineRefusal[]): EngineRefusal {
    return refusals.reduce((deepest, refusal) => (deepest.path.length > refusal.path.length ? deepest : refusal));
  }

  under(path: readonly string[]): ValidationError {
    return { path: [...path, ...this.path], message: this.message() };
  }

  private message(): string {
    const { keyword, keywordLocation, error } = this.unit;
    const [, values = ''] = error.match(/(?:any of \[|Expected |property )(.*?)\]?\.$/) ?? [];
    const list = values.replaceAll('","', '", "');

    switch (keyword) {
      case 'enum': return `${keywordLocation.includes('/propertyNames') ? 'Unknown key' : 'Unknown value'}. It takes ${list}.`;
      case 'type': return `Expected ${list.replaceAll('"', '')}, got ${error.match(/type "(\w+)"/)?.[1]}.`;
      case 'required': return `${list} is missing.`;
      default: return error;
    }
  }

  /** `#/city/zip` is a JSON Pointer, where `~1` and `~0` spell `/` and `~`. */
  private static pathOf(location: string): string[] {
    return location.replace(/^#/, '').split('/').filter(Boolean)
      .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
  }
}
