import { isObject } from '../../lib/utils.js';
import { Shapes, type Shape } from './Shape.js';

type MemberShape = Shape & { readOnly?: boolean; writeOnly?: boolean };

interface Member {
  key: string;
  shape: MemberShape;
  value: unknown;
}

/** A list or an object, read with the shape of each thing it holds. */
export class NestedValue {
  private readonly base;

  constructor(shape: Shape | undefined, private readonly value: unknown) {
    this.base = Shapes.of(shape).base;
  }

  /** What it holds that has a rule or a date of its own, or holds something that may. */
  members(): Member[] {
    const { base, value } = this;
    if (base?.type === 'array' && base.items && Array.isArray(value)) {
      const shape = base.items as MemberShape;

      return NestedValue.isPlain(shape) ? [] : value.map((item, index) => ({ key: String(index), shape, value: item }));
    }

    return this.properties()
      .filter(([key, shape]) => !NestedValue.isPlain(shape) && (value as Record<string, unknown>)[key] !== undefined && Object.hasOwn(value as object, key))
      .map(([key, shape]) => ({ key, shape, value: (value as Record<string, unknown>)[key] }));
  }

  /** The same, each member replaced by what `change` makes of it; an empty one stays so. */
  map(change: (member: Member) => unknown): unknown {
    const members = this.members().filter(({ value }) => value !== null && value !== undefined);
    if (members.length === 0) return this.value;
    const copy = (Array.isArray(this.value) ? [...this.value] : { ...(this.value as object) }) as Record<string, unknown>;
    for (const member of members) copy[member.key] = change(member);

    return copy;
  }

  /** The same without what a caller never reads: a `writeOnly` property, and one a closed shape does not name. */
  visible(): unknown {
    const properties = this.properties();
    if (properties.length === 0) return this.value;
    const shapes = new Map(properties);
    const isClosed = this.base?.additionalProperties === false;

    return Object.fromEntries(Object.entries(this.value as object).filter(([key]) =>
      shapes.has(key) ? !shapes.get(key)!.writeOnly : !isClosed));
  }

  private static isPlain(shape: MemberShape): boolean {
    return !shape.readOnly && !shape.writeOnly && !['date', 'object', 'array'].includes(Shapes.typeOf(shape) ?? '');
  }

  private properties(): [string, MemberShape][] {
    const { base, value } = this;

    return base?.type === 'object' && base.properties && isObject(value)
      ? Object.entries(base.properties as Record<string, MemberShape>)
      : [];
  }
}
