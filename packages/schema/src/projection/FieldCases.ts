import { Boundary } from '../axis/boundary/Boundary.js';
import { Lifecycle } from '../axis/lifecycle/Lifecycle.js';
import { Role } from '../axis/role/Role.js';
import { Shapes } from '../axis/shape/Shape.js';
import type { Field } from '../field/Field.js';
import { InputValidator } from '../validator/InputValidator.js';
import type { ValidationCase } from './ValidationCase.js';

interface InvalidValue {
  why: string;
  value: unknown;
}

/** The inputs one field must refuse, each made from a valid row by changing that field alone. */
export class FieldCases {
  constructor(
    private readonly name: string,
    private readonly field: Field,
    private readonly validRow: Record<string, unknown>,
  ) {}

  all(): ValidationCase[] {
    return [...this.absent(), ...this.notForTheCaller(), ...this.immutable(), ...this.invalid()];
  }

  private absent(): ValidationCase[] {
    const { [this.name]: _value, ...input } = this.validRow;
    const isRequired = InputValidator.of({ [this.name]: this.field }).requires(this.field);

    return isRequired && this.name in this.validRow ? [this.caseOf('absent', input)] : [];
  }

  private notForTheCaller(): ValidationCase[] {
    return [
      ...(Boundary.of(this.field).readOnly() || Lifecycle.of(this.field).stampedAtCreate() ? [this.caseWith('supplied although read-only', this.wrongType())] : []),
      ...(Role.of(this.field).isCollection() ? [this.caseWith('supplied although the other side carries it', [])] : []),
    ];
  }

  private immutable(): ValidationCase[] {
    if (!Lifecycle.of(this.field).immutable() || Role.of(this.field).isPrimary()) return [];

    return [this.caseOf('supplied on an update', { [this.name]: this.validRow[this.name] ?? this.wrongType() }, true)];
  }

  private invalid(): ValidationCase[] {
    if (!(this.name in this.validRow) || Role.of(this.field).isReference()) return [];

    return [{ why: 'of the wrong type', value: this.wrongType() }, ...this.outOfBounds()].map(({ why, value }) => this.caseWith(why, value));
  }

  private caseWith(why: string, value: unknown): ValidationCase {
    return this.caseOf(why, { ...this.validRow, [this.name]: value });
  }

  private caseOf(why: string, input: Record<string, unknown>, patch = false): ValidationCase {
    return { why: `${this.name} ${why}`, input, patch, expect: { reject: this.name } };
  }

  private wrongType(): unknown {
    return Shapes.typesOf(this.field.shape).includes('string') ? 42 : 'not-a-value-of-this-shape';
  }

  private outOfBounds(): InvalidValue[] {
    const shape = Shapes.of(this.field.shape).base;
    switch (shape?.type) {
      case 'string': return [
        ...this.beyond(shape.minLength || undefined, 'shorter than min', (min) => 'x'.repeat(min - 1)),
        ...this.beyond(shape.maxLength, 'longer than max', (max) => 'x'.repeat(max + 1)),
        ...(shape.enum ? [{ why: 'outside the stated set', value: '__not-in-enum__' }] : []),
      ];
      case 'number':
      case 'integer': return [
        ...this.beyond(shape.minimum, 'below minimum', (minimum) => minimum - 1),
        ...this.beyond(shape.maximum, 'above maximum', (maximum) => maximum + 1),
        ...this.beyond(shape.exclusiveMinimum, 'at the exclusive minimum', (minimum) => minimum),
        ...this.beyond(shape.exclusiveMaximum, 'at the exclusive maximum', (maximum) => maximum),
        ...(shape.enum ? [{ why: 'outside the stated set', value: Math.max(...shape.enum.filter((value) => typeof value === 'number')) + 1 }] : []),
      ];
      case 'array': return [
        ...this.beyond(shape.minItems || undefined, 'fewer items than min', () => []),
        ...this.beyond(shape.maxItems, 'more items than max', (max) => Array.from({ length: max + 1 }, () => null)),
      ];
      default: return [];
    }
  }

  /** A value just past a bound, none when the shape states no such bound. */
  private beyond(bound: number | boolean | undefined, why: string, valueFor: (bound: number) => unknown): InvalidValue[] {
    return typeof bound !== 'number' ? [] : [{ why, value: valueFor(bound) }];
  }
}
