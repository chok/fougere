import { BootError } from '../BootError.js';
import {
  FieldSet,
  lowerFirst,
  Shapes,
  type Field,
  type SchemaView,
  type Shape,
  type TypeNode,
} from '@fougere/schema';
import { Markers } from '../extension/Markers.js';
import type { BindingSource } from '../wire/binding.js';
import type { DeclaredType, Primitive, RawType } from '../wire/DeclaredType.js';
import type { TypeRef } from '../wire/TypeRef.js';

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

/** Where a value comes from, before the parameter it fills is named. */
type Filling = DistributiveOmit<BindingSource, 'name'>;

/** The types a collector fills, by name: those of a frond, or whatever its scope answers. */
export interface Collected {
  has(typeName: string): boolean;
}

/** A type written as a value in a `fronds.ts`: how a signature names it, what fills a parameter of it, and the body it states. */
export class WrittenType {
  private static readonly PRIMITIVES: Record<string, Primitive> = {
    number: 'number',
    integer: 'number',
    boolean: 'boolean',
  };

  private constructor(
    readonly ref: TypeRef,
    private readonly filling: Filling,
    readonly body?: SchemaView,
  ) {}

  static read(type: DeclaredType): WrittenType {
    if (typeof type === 'string') return WrittenType.ofShape({ type }, type);
    if (WrittenType.isMarker(type)) return WrittenType.ofMarker(type);
    if (WrittenType.isField(type))
      return WrittenType.ofShape(type.shape, WrittenType.spell(type.shape));
    if (WrittenType.isArray(type)) return WrittenType.ofArray(type);
    if (WrittenType.isRaw(type)) return WrittenType.ofRaw(type);

    return new WrittenType({ raw: type.name, name: type.name }, { kind: 'input' }, type);
  }

  /** A type core has a marker for, as `Create(Post)` writes it. */
  static isMarker(type: unknown): type is TypeNode {
    if (type === null || (typeof type !== 'object' && typeof type !== 'function'))
      return false;

    return (
      'of' in type &&
      'args' in type &&
      typeof type.of === 'string' &&
      Array.isArray(type.args)
    );
  }

  static isRaw(type: DeclaredType): type is RawType {
    return typeof type === 'object' && 'raw' in type && typeof type.raw === 'string';
  }

  static isField(type: DeclaredType): type is Field {
    return typeof type === 'object' && 'shape' in type;
  }

  static isArray(type: DeclaredType): type is Extract<DeclaredType, readonly unknown[]> {
    return Array.isArray(type);
  }

  source(collected: Collected): Filling {
    return this.isCollectedBy(collected)
      ? { kind: 'collector', typeName: lowerFirst(this.ref.name) }
      : this.filling;
  }

  /** A collector fills a type by its name, an entity or any class — never what a request sends, `Create<User>`. */
  isCollectedBy(collected: Collected): boolean {
    const isOpen = this.body !== undefined || this.filling.kind === 'unknown';

    return isOpen && !this.ref.sent && collected.has(lowerFirst(this.ref.name));
  }

  private static ofShape(shape: Shape, raw: string): WrittenType {
    return new WrittenType(
      { raw, name: WrittenType.primitiveOf(shape) },
      { kind: 'param', shape },
    );
  }

  /** `[Post, 'title']` is a field of an entity, `[Post]` a list. */
  private static ofArray(type: Extract<DeclaredType, readonly unknown[]>): WrittenType {
    if (type.length === 2) return WrittenType.ofField(type);

    const { ref, filling } = WrittenType.read(type[0]);

    return new WrittenType(
      { ...ref, raw: `${ref.raw}[]`, array: true },
      filling.kind === 'param'
        ? { kind: 'param', shape: { type: 'array', items: filling.shape } }
        : { kind: 'unknown' },
    );
  }

  /** An object type is a body no value stands for; any other is a type nothing fills. */
  private static ofRaw({ raw }: RawType): WrittenType {
    return new WrittenType(
      { raw, name: raw },
      { kind: raw.includes('{') ? 'input' : 'unknown' },
    );
  }

  private static ofMarker({ of, args }: TypeNode): WrittenType {
    const marker = Markers.resolve(of);
    const [argument] = args;
    const ref: TypeRef = {
      raw: args.length > 0 ? `${of}<${args.map(({ name }) => name).join(', ')}>` : of,
      name: of,
    };
    if (marker.listens && argument)
      return new WrittenType(ref, {
        kind: 'event',
        eventName: lowerFirst(argument.name),
      });
    if (marker.listens) return new WrittenType(ref, { kind: 'unknown' });
    if (marker.value) return new WrittenType(ref, { kind: 'value', type: of });

    const part = marker.request?.(...args);
    if (!part) return new WrittenType(ref, { kind: 'unknown' });
    if ('listOptions' in part) return new WrittenType(ref, { kind: 'query' });
    if ('field' in part) {
      const field = WrittenType.ofField(part.field, part.designates);

      return new WrittenType({ ...ref, name: field.ref.name }, field.filling);
    }

    return new WrittenType(
      { ...ref, name: argument?.name ?? of, sent: true },
      { kind: 'input' },
      part.body,
    );
  }

  private static ofField(
    [entity, name]: readonly [SchemaView, string],
    designates?: true,
  ): WrittenType {
    const fields = entity.getFields();
    const shape = fields[name]?.shape;
    if (!fields[name]) {
      throw new BootError({
        code: 'field-unknown',
        subject: `${entity.name}.${name}`,
        message: `${entity.name} has no field '${name}', so [${entity.name}, '${name}'] names nothing.`,
      });
    }

    const isDesignating = designates || new FieldSet(fields).primary === name;

    return new WrittenType(
      { raw: `${entity.name}['${name}']`, name: WrittenType.primitiveOf(shape) },
      {
        kind: 'param',
        shape,
        field: { entity: entity.name, name },
        ...(isDesignating ? { identifies: entity.name } : {}),
      },
    );
  }

  private static spell(shape: Shape): string {
    return (
      shape.enum?.map((one) => JSON.stringify(one)).join(' | ') ??
      WrittenType.primitiveOf(shape)
    );
  }

  private static primitiveOf(shape: Shape | undefined): Primitive {
    return WrittenType.PRIMITIVES[String(Shapes.withoutNull(shape)?.type)] ?? 'string';
  }
}
