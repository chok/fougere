import { dotted, Format, JsonSchemaValidator, type JsonSchema } from '@fougere/schema';
import { CARDINALITIES } from '../Cardinality.js';
import { ErrorCode } from '../ErrorCode.js';
import { FougereError } from '../FougereError.js';
import { OPERATION_KINDS } from '../OperationKind.js';
import type { CardOp } from './CardOp.js';
import { CARD_FORMAT, type IdentityCard } from './IdentityCard.js';

const param = Format.of()
  .key('name', Format.text)
  .key('from', Format.text)
  .key('optional', Format.flag)
  .key('schema', Format.anything)
  .needs('name', 'from')
  .closed();

const op = Format.of()
  .key('name', Format.text)
  .key('description', Format.text)
  .key('input', Format.anything)
  .key('output', Format.anything)
  .key('cardinality', Format.tokens(CARDINALITIES))
  .key('errors', Format.listOf(Format.tokens(Object.values(ErrorCode))))
  .key('listens', Format.text)
  .key('params', Format.listOf(param))
  .key('kind', Format.tokens(OPERATION_KINDS))
  .needs('name', 'kind', 'params')
  .closed();

const facade = Format.of().key('name', Format.text).key('ops', Format.listOf(op)).needs('name', 'ops').closed();
const entity = Format.of().key('name', Format.text).key('schema', Format.anything).needs('name', 'schema').closed();
const fact = Format.of().key('name', Format.text).key('schema', Format.anything).needs('name').closed();

const frond = Format.of()
  .key('name', Format.text)
  .key('entities', Format.listOf(entity))
  .key('facades', Format.listOf(facade))
  .key('facts', Format.listOf(fact))
  .needs('name', 'entities', 'facades')
  .closed();

const card = Format.of('card').key('x-fougere-card', Format.text).key('fronds', Format.listOf(frond)).needs('fronds').closed();

/** Reads the card another process answered: judged whole at this version's format or below, its unknown words set aside when newer. */
export class IdentityCardReader {
  private static readonly judge = JsonSchemaValidator.of(card.schema as JsonSchema);

  constructor(
    private readonly answered: unknown,
    /** Who answered it, as a refusal names them. */
    private readonly source: string,
  ) {}

  read(): IdentityCard {
    const [major, minor] = this.format();
    const [readsMajor, readsMinor] = CARD_FORMAT.split('.').map(Number);
    if (major !== readsMajor) this.refuse(`it is written in card format ${major}, and this version reads format ${readsMajor}`);

    const read = minor > readsMinor! ? this.withKnownWordsOnly() : this.answered;
    const refusal = IdentityCardReader.judge.refusalOf(read, []);
    if (refusal) this.refuse(`${this.namedPath(read, refusal.path)}: ${refusal.message.replace(/\.$/, '')}`);

    return read as IdentityCard;
  }

  private format(): [number, number] {
    const stated = (this.answered as IdentityCard | undefined)?.['x-fougere-card'];
    const [major, minor] = (typeof stated === 'string' ? stated : CARD_FORMAT).split('.').map(Number);

    return [major ?? NaN, minor ?? 0];
  }

  private withKnownWordsOnly(): unknown {
    const written = this.answered as IdentityCard;

    return {
      ...this.keep(written, ['x-fougere-card', 'fronds']),
      fronds: this.each(written.fronds, (one) => ({
        ...this.keep(one, ['name', 'entities', 'facades', 'facts']),
        facades: this.each(one.facades, (served) => ({
          ...this.keep(served, ['name', 'ops']),
          ops: this.each(served.ops, (written) => this.knownWordsOf(written)),
        })),
      })),
    };
  }

  private knownWordsOf(written: CardOp): Partial<CardOp> {
    const { cardinality, errors, ...known } = this.keep(written,
      ['name', 'description', 'input', 'output', 'cardinality', 'errors', 'listens', 'params', 'kind']);
    const codes = Object.values(ErrorCode);

    return {
      ...known,
      ...(Array.isArray(errors) && { errors: errors.filter((code) => codes.includes(code)) }),
      ...(cardinality && CARDINALITIES.includes(cardinality) && { cardinality }),
    };
  }

  /** What is no list is left as it is, for the judge to refuse. */
  private each<T>(list: readonly T[] | undefined, read: (one: T) => unknown): unknown {
    return Array.isArray(list) ? list.map(read) : list;
  }

  private keep<T extends object>(written: T, keys: readonly string[]): Partial<T> {
    return Object.fromEntries(Object.entries(written ?? {}).filter(([key]) => keys.includes(key))) as Partial<T>;
  }

  /** A path naming what it goes through, where the card gives a position. */
  private namedPath(read: unknown, path: readonly string[]): string {
    let walked: unknown = read;
    const named = path.map((segment) => {
      walked = (walked as Record<string, unknown> | undefined)?.[segment];
      const name = (walked as { name?: unknown } | undefined)?.name;

      return /^\d+$/.test(segment) && typeof name === 'string' ? `'${name}'` : segment;
    });

    return dotted(named);
  }

  private refuse(what: string): never {
    throw new FougereError({
      code: ErrorCode.INTERNAL_ERROR,
      message:
        `${this.source} answered an invalid description of itself: ${what}. `
        + 'Check that this address serves a Fougere app of a compatible version.',
    });
  }
}

/**
 * The card a reader may walk: judged whole when written at or below this version's format, its unknown words set aside when newer.
 * Ex: an op with no `kind`, or `kind: 'banane'` in a `1.0` card, is refused.
 */
export function assertIdentityCard(value: unknown, source: string): IdentityCard {
  return new IdentityCardReader(value, source).read();
}
