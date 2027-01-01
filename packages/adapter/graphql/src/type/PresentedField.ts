import { WrittenOutput, type PresenterFieldMeta } from '@fougere/core';
import { ShapeTypes } from './ShapeTypes.js';
import type { TypeConfig } from './TypeConfig.js';

const SCALARS: Record<string, string> = {
  number: 'Float',
  boolean: 'Boolean',
  string: 'String',
};

/** A field a presenter computes, read off the row the facade answered. */
export class PresentedField {
  constructor(private readonly field: PresenterFieldMeta) {}

  define(t: any, viewType?: TypeConfig['viewType']): any {
    const { name } = this.field;
    const type = this.typeIn(viewType);
    if (type)
      return t.field({
        type,
        nullable: true,
        resolve: (parent: any) => parent?.[name] ?? null,
      });

    return t.field({
      type: 'String',
      nullable: true,
      resolve: async (parent: any) => ShapeTypes.textOf(await parent?.[name]) ?? null,
    });
  }

  /** Nothing for a type GraphQL has no word for, which goes out as text. */
  private typeIn(viewType: TypeConfig['viewType']): any {
    const { name, output } = this.field;
    if (output === undefined) return undefined;

    const written = new WrittenOutput(output);
    const { output: view } = written.answer();
    const { name: typeName, array: isList } = written.returnType();
    const type = view ? viewType?.(view, name) : SCALARS[typeName];

    return type && isList ? [type] : type;
  }
}
