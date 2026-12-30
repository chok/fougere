import type { Fields } from './field/Fields.js';
import type { SchemaView } from './SchemaView.js';

export class SchemaDerivation {
  private constructor(
    readonly source: SchemaView,
    readonly nameOf: Readonly<Record<string, string | undefined>>,
  ) {}

  static first(source: SchemaView, fields: Fields): SchemaDerivation {
    return new SchemaDerivation(
      source,
      Object.fromEntries(Object.keys(fields).map((key) => [key, key])),
    );
  }

  rename(newName: (key: string) => string | undefined): SchemaDerivation {
    return new SchemaDerivation(
      this.source,
      Object.fromEntries(
        Object.entries(this.nameOf).map(([sourceName, name]) => [
          sourceName,
          name === undefined ? undefined : newName(name),
        ]),
      ),
    );
  }

  get sourceName(): string {
    return this.source.name;
  }

  get anchor(): SchemaView {
    const source = this.source;

    return source.anchored !== undefined || !source.derivation
      ? source
      : source.derivation.anchor;
  }
}
