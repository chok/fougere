import { EmbeddedFields } from '../../field/EmbeddedFields.js';
import type { Field } from '../../field/Field.js';
import { Format, type Accepted } from '../../lib/Format.js';
import type { Verdict } from '../../lib/Verdict.js';
import { SchemaError } from '../../SchemaError.js';
import { Shapes, type Shape } from '../shape/Shape.js';
import { Lifecycle } from '../lifecycle/Lifecycle.js';
import { Role } from '../role/Role.js';
import { Boundaries } from './Boundaries.js';
import type { Decoder } from './Decoder.js';
import type { Encoder } from './Encoder.js';
import { RowBoundary } from './RowBoundary.js';

const closedOrCodec = <Verb extends 'decode' | 'encode'>(verb: Verb) =>
  Format.either(Format.tokens(['closed']), Format.of().key(verb, Format.text).needs(verb).closed());

const RULES = Format.of().key('in', closedOrCodec('decode')).key('out', closedOrCodec('encode')).closed();

const BOUNDARY = Format.named(
  'axis/boundary',
  Format.either(Format.text.as<'isoDate' | (string & {})>(), RULES),
);

export type BoundaryRules = Accepted<typeof RULES>;

export type BoundaryRef = Accepted<typeof BOUNDARY>;

/**
 * What crosses between a caller and the code: whether a field may, and how its value is converted.
 * Ex: `Boundary.of(field).in === 'closed'` when a caller may not write it.
 */
export class Boundary {
  static readonly format = BOUNDARY;

  readonly decode: Decoder;

  readonly encode: Encoder;

  readonly in: BoundaryRules['in'];
  readonly out: BoundaryRules['out'];

  private constructor({ in: incoming, out: outgoing }: BoundaryRules, shape: Shape | undefined) {
    this.in = incoming;
    this.out = outgoing;
    const encode = typeof outgoing === 'object' ? Boundaries.encoders.resolve(outgoing.encode) : (value: unknown) => value;

    this.decode = typeof incoming === 'object' ? Boundaries.decoders.resolve(incoming.decode) : (value) => Boundary.fromWire(shape, value);
    this.encode = outgoing === 'closed' ? encode : (value) => Boundary.toWire(shape, encode(value));
  }

  static of(field: Field): Boundary {
    return new Boundary(Boundary.rulesOf(field), field.shape);
  }

  /** A date the server sets and rows another table holds are closed to a caller too. */
  static rulesOf(field: Field): BoundaryRules {
    const isFilled = Lifecycle.of(field).create?.now || Role.of(field).relation?.kind === 'many';

    return isFilled ? { ...Boundary.declaredBy(field), in: 'closed' } : Boundary.declaredBy(field);
  }

  static closing(field: Field, way: 'in' | 'out'): BoundaryRules {
    return { ...Boundary.declaredBy(field), [way]: 'closed' };
  }

  private static declaredBy({ boundary }: Field): BoundaryRules {
    if (typeof boundary !== 'string') return boundary ?? {};
    const alias = Boundaries.aliases.find(boundary);
    if (!alias) throw new SchemaError(`Unknown boundary alias: '${boundary}'`);

    return alias;
  }

  /** A value the code wrote is converted already: only a date may still be a text. */
  static readDates(shape: Shape | undefined, value: unknown): Verdict {
    return Boundary.fromWire(shape, value, (field, member) => Boundary.readDates(field.shape, member));
  }

  private static fromWire(shape: Shape | undefined, value: unknown, read = (field: Field, member: unknown) => Boundary.of(field).decode(member)): Verdict {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.decoders.resolve('isoDate')(value);
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return { value };
    const row = embedded.toRow(value);
    const verdict = new RowBoundary(embedded.fieldsOf(row)).decode(row, read);

    return 'value' in verdict ? { value: embedded.toValue(verdict.value as Record<string, unknown>) } : verdict;
  }

  private static toWire(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.encoders.resolve('isoDate')(value);
    const embedded = EmbeddedFields.of(shape);
    if (!embedded?.holds(value)) return value;
    const row = embedded.toRow(value);

    return embedded.toValue(new RowBoundary(embedded.fieldsOf(row)).encode(row, embedded.isClosed));
  }
}

declare module '../../FougereFieldAxes.js' {
  interface FougereFieldAxes {
    readonly boundary?: BoundaryRef;
  }
}
