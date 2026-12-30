import type { Field } from '../../field/Field.js';
import { Format, type Accepted } from '../../lib/Format.js';
import type { Verdict } from '../../lib/Verdict.js';
import { SchemaError } from '../../SchemaError.js';
import { NestedValue } from '../shape/NestedValue.js';
import { Shapes, type Shape } from '../shape/Shape.js';
import { Lifecycle } from '../lifecycle/Lifecycle.js';
import { Role } from '../role/Role.js';
import { Boundaries } from './Boundaries.js';
import type { Decoder } from './Decoder.js';
import type { Encoder } from './Encoder.js';

const closedOrCodec = <Verb extends 'decode' | 'encode'>(verb: Verb) =>
  Format.either(Format.tokens(['closed']), Format.of().key(verb, Format.text).needs(verb).closed());

const RULES = Format.of().key('in', closedOrCodec('decode')).key('out', closedOrCodec('encode')).closed();

const BOUNDARY = Format.named(
  'axis/boundary',
  Format.either(Format.text.as<'isoDate' | (string & {})>(), RULES),
);

export type BoundaryRules = Accepted<typeof RULES>;

export type BoundaryRef = Accepted<typeof BOUNDARY>;

export class Boundary {
  static readonly format = BOUNDARY;

  /** What arrives, turned into what the code reads. */
  readonly decode: Decoder;

  /** What the code holds, turned into what travels, without what a caller never reads. */
  readonly encode: Encoder;

  readonly in: BoundaryRules['in'];
  readonly out: BoundaryRules['out'];

  private constructor({ in: incoming, out: outgoing }: BoundaryRules, shape: Shape | undefined, closed?: 'closed') {
    this.in = closed ?? incoming;
    this.out = outgoing;
    const encode = typeof outgoing === 'object' ? Boundaries.encoders.resolve(outgoing.encode) : (value: unknown) => Boundary.toWire(shape, value);

    this.decode = typeof incoming === 'object' ? Boundaries.decoders.resolve(incoming.decode) : (value) => Boundary.fromWire(shape, value);
    this.encode = outgoing === 'closed' ? (value) => value : (value) => Boundary.withoutSecrets(shape, encode(value));
  }

  /** A date the server sets and rows another table holds are closed to a caller, as `readOnly()` is. */
  static of(field: Field): Boundary {
    const isClosed = Lifecycle.of(field).create?.now || Role.of(field).relation?.kind === 'many';

    return new Boundary(Boundary.rulesOf(field), field.shape, isClosed ? 'closed' : undefined);
  }

  /** The rules of a field once `readOnly()` or `writeOnly()` closed one way. */
  static closing(field: Field, way: 'in' | 'out'): BoundaryRules {
    return { ...Boundary.rulesOf(field), [way]: 'closed' };
  }

  static rulesOf({ boundary }: Field): BoundaryRules {
    if (typeof boundary !== 'string') return boundary ?? {};
    const alias = Boundaries.aliases.find(boundary);
    if (!alias) throw new SchemaError(`Unknown boundary alias: '${boundary}'`);

    return alias;
  }

  /** Ex: the text of a `date-time` becomes a `Date`, inside `json(Address)` too. */
  static fromWire(shape: Shape | undefined, value: unknown): Verdict {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.decoders.resolve('isoDate')(value);
    let refusal: Verdict | undefined;
    const decoded = new NestedValue(shape, value).map((member) => {
      const verdict = Boundary.fromWire(member.shape, member.value);
      if ('value' in verdict) return verdict.value;
      refusal ??= { ...verdict, path: [member.key, ...(verdict.path ?? [])] };

      return undefined;
    });

    return refusal ?? { value: decoded };
  }

  static toWire(shape: Shape | undefined, value: unknown): unknown {
    if (Shapes.typeOf(shape) === 'date') return Boundaries.encoders.resolve('isoDate')(value);

    return new NestedValue(shape, value).map((member) => Boundary.toWire(member.shape, member.value));
  }

  private static withoutSecrets(shape: Shape | undefined, value: unknown): unknown {
    return new NestedValue(shape, new NestedValue(shape, value).visible())
      .map((member) => Boundary.withoutSecrets(member.shape, member.value));
  }
}

declare module '../../FougereFieldAxes.js' {
  interface FougereFieldAxes {
    readonly boundary?: BoundaryRef;
  }
}
