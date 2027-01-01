import type { OutputUnit } from '@cfworker/json-schema';
import type { ValidationError } from '../lib/ValidationError.js';

export class EngineRefusal {
  readonly path: readonly string[];

  constructor(private readonly unit: OutputUnit) {
    this.path = EngineRefusal.pathOf(unit.instanceLocation);
  }

  get isReason(): boolean {
    return this.unit.keyword !== 'false';
  }

  get key(): string {
    return this.path[0] ?? '';
  }

  static deepest(refusals: readonly EngineRefusal[]): EngineRefusal {
    return refusals.reduce((deepest, refusal) =>
      deepest.path.length > refusal.path.length ? deepest : refusal,
    );
  }

  under(path: readonly string[]): ValidationError {
    return { path: [...path, ...this.path], message: this.message() };
  }

  private message(): string {
    const { keyword, keywordLocation, error } = this.unit;
    const [, values = ''] =
      error.match(/(?:any of \[|Expected |property )(.*?)\]?\.$/) ?? [];
    const list = values.replaceAll('","', '", "');

    switch (keyword) {
      case 'enum':
        return `${keywordLocation.includes('/propertyNames') ? 'Unknown key' : 'Unknown value'}. It takes ${list}.`;
      case 'type':
        return `Expected ${list.replaceAll('"', '')}, got ${error.match(/type "(\w+)"/)?.[1]}.`;
      case 'required':
        return `${list} is missing.`;
      default:
        return error;
    }
  }

  /** A JSON Pointer, `#/city/zip`: it writes `/` as `~1` and `~` as `~0`. */
  private static pathOf(location: string): string[] {
    return location
      .replace(/^#/, '')
      .split('/')
      .filter(Boolean)
      .map((segment) => segment.replace(/~1/g, '/').replace(/~0/g, '~'));
  }
}
