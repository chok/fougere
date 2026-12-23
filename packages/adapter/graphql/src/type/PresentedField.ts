import type { Entity } from '@fougere/schema';
import { ShapeTypes } from './ShapeTypes.js';
import type { TypeConfig } from './TypeConfig.js';

type FieldMeta = NonNullable<TypeConfig['presenterFieldMeta']>[number];

const SCALARS: Record<string, string> = { number: 'Float', boolean: 'Boolean', string: 'String' };

/** A field a presenter computes, read off the row the facade answered. */
export class PresentedField {
  constructor(
    private readonly name: string,
    private readonly meta?: FieldMeta,
    private readonly view?: Entity | [Entity],
  ) {}

  define(t: any, viewType?: TypeConfig['viewType']): any {
    const nullable = this.meta?.nullable ?? true;
    const type = this.view && viewType ? this.typeOfView(viewType) : this.scalar();
    if (type) return t.field({ type, nullable, resolve: (parent: any) => parent?.[this.name] ?? null });

    return t.field({ type: 'String', nullable, resolve: async (parent: any) => ShapeTypes.textOf(await parent?.[this.name]) ?? null });
  }

  private typeOfView(viewType: NonNullable<TypeConfig['viewType']>): any {
    return Array.isArray(this.view) ? [viewType(this.view[0], this.name)] : viewType(this.view!, this.name);
  }

  private scalar(): any {
    const scalar = SCALARS[this.meta?.returnType ?? ''];

    return scalar && this.meta?.list ? [scalar] : scalar;
  }
}
