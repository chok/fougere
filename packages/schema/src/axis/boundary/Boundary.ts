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

export type BoundaryRules = Accepted<typeof Boundary.rules>;

export type BoundaryRef = Accepted<typeof Boundary.format>;

/**
 * What crosses between a caller and the code: whether a field may, and how its value is converted.
 * Ex: `new Boundary(field).in === 'closed'` when a caller may not write it.
 */
export class Boundary {
  static readonly rules = Format.object().key('in', Boundary.closedOr('decode')).key('out', Boundary.closedOr('encode')).closed();

  static readonly format = Format.named('axis/boundary', Format.either(Format.text.as<'isoDate' | (string & {})>(), Boundary.rules));

  private static closedOr<Verb extends 'decode' | 'encode'>(verb: Verb) {
    return Format.either(Format.tokens(['closed']), Format.object().key(verb, Format.text).needs(verb).closed());
  }

  readonly decode: Decoder;

  readonly encode: Encoder;

  readonly in: BoundaryRules['in'];
  readonly out: BoundaryRules['out'];

  constructor(field: Field) {
    const { shape } = field;
    const { in: incoming, out: outgoing } = Boundary.rulesOf(field);
    this.in = incoming;
    this.out = outgoing;
    const encode = typeof outgoing === 'object' ? Boundaries.encoders.resolve(outgoing.encode) : (value: unknown) => value;

    this.decode = typeof incoming === 'object' ? Boundaries.decoders.resolve(incoming.decode) : (value) => Boundary.fromWire(shape, value);
    this.encode = outgoing === 'closed' ? encode : (value) => Boundary.toWire(shape, encode(value));
  }

  static rulesOf(field: Field): BoundaryRules {
    const isFilled = new Lifecycle(field).create?.now || new Role(field).relation?.kind === 'many';

    return isFilled ? { ...Boundary.declaredBy(field), in: 'closed' } : Boundary.declaredBy(field);
  }

  static closing<Way extends 'in' | 'out'>(field: Field, way: Way): BoundaryRules & Record<Way, 'closed'> {
    return { ...Boundary.declaredBy(field), [way]: 'closed' } as BoundaryRules & Record<Way, 'closed'>;
  }

  private static declaredBy({ boundary }: Field): BoundaryRules {
    if (typeof boundary !== 'string') return boundary ?? {};
    const alias = Boundaries.aliases.find(boundary);
    if (!alias) throw new SchemaError(`Unknown boundary alias: '${boundary}'`);

    return alias;
  }

  static readDates(shape: Shape | undefined, value: unknown): Verdict {
    return Boundary.fromWire(shape, value, (field, member) => Boundary.readDates(field.shape, member));
  }

  private static fromWire(shape: Shape | undefined, value: unknown, read = (field: Field, member: unknown) => new Boundary(field).decode(member)): Verdict {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.decoders.resolve('isoDate')(value);
    const embedded = EmbeddedFields.in(shape);
    if (!embedded?.holds(value)) return { value };
    const row = embedded.toRow(value);
    const verdict = new RowBoundary(embedded.fieldsOf(row)).decode(row, read);

    return 'value' in verdict ? { value: embedded.toValue(verdict.value as Record<string, unknown>) } : verdict;
  }

  private static toWire(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.encoders.resolve('isoDate')(value);
    const embedded = EmbeddedFields.in(shape);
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
