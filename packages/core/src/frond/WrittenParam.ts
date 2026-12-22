import { Shapes, type SchemaView } from '@fougere/schema';
import type { BindingPlan } from '../wire/binding.js';
import type { DeclaredParam, DeclaredType } from '../wire/DeclaredType.js';
import type { Param } from '../wire/Param.js';
import { WrittenType, type Collected } from './WrittenType.js';

/** One value written with its type, and whether it may be absent or null. */
export interface Written {
  type: DeclaredType;
  optional?: true;
  nullable?: true;
}

/** A parameter of an operation written by hand. */
export class WrittenParam {
  private readonly type: WrittenType;

  private readonly written: Written;

  constructor(readonly name: string, declared: DeclaredParam) {
    this.written = WrittenParam.unwrap(declared);
    this.type = WrittenType.read(this.written.type);
  }

  /** A type written bare says neither `optional` nor `nullable`. */
  static unwrap(declared: DeclaredParam): Written {
    const isWrapped = typeof declared === 'object' && declared !== null && !Array.isArray(declared) && 'type' in declared;

    return isWrapped ? declared as Written : { type: declared as DeclaredType };
  }

  /** The body it states, unless a collector fills it. */
  body(collected: Collected): SchemaView | undefined {
    return this.type.isCollectedBy(collected) ? undefined : this.type.body;
  }

  binding(collected: Collected): BindingPlan[number] {
    const { nullable, optional = false } = this.written;
    const source = this.type.source(collected);
    if (source.kind !== 'param') return { name: this.name, source, optional } as BindingPlan[number];

    const shape = nullable ? Shapes.nullable(source.shape!) : source.shape;

    return { name: this.name, source: { ...source, shape, name: this.name }, optional };
  }

  /** The parameter as a signature states it. */
  signed(): Param {
    const { nullable, optional } = this.written;

    return {
      name: this.name,
      type: { ...this.type.ref, ...(nullable ? { nullable: true } : {}) },
      ...(optional ? { optional: true } : {}),
    };
  }
}
