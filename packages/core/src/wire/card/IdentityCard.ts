import { dotted, Format, JsonSchemaValidator, type JsonSchema, type SchemaDescriptor } from '@fougere/schema';
import { CARDINALITIES } from '../Cardinality.js';
import { ErrorCode } from '../ErrorCode.js';
import { FougereError } from '../FougereError.js';
import { OPERATION_KINDS } from '../OperationKind.js';
import type { CardOp } from './CardOp.js';

/** What an app hosts — the wire projection of its scanned fronds. */
export interface IdentityCard {
  /** The card format it was written in, `major.minor`; absent reads as the format this version writes. */
  'x-fougere-card'?: string;
  fronds: {
    name: string;
    /** What the frond STORES — one schema per entity, under the entity's name. */
    entities: { name: string; schema: SchemaDescriptor }[];
    /** What the frond answers: one entry per address, each op with its own input and output. */
    facades: { name: string; ops: CardOp[] }[];
    /** The facts this frond ANNOUNCES — one entry per `Emit<T>` its handlers inject. */
    facts: { name: string; schema?: SchemaDescriptor }[];
  }[];
}

/** The card format this version writes and judges whole: a newer minor only adds words, which a reader sets aside. */
export const CARD_FORMAT = '2.0';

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

const judge = JsonSchemaValidator.of(card.schema as JsonSchema);

/**
 * The card a reader may walk: judged whole when written at or below this version's format, its unknown words set aside when newer.
 * Ex: an op with no `kind`, or `kind: 'banane'` in a `1.0` card, is refused.
 */
export function assertIdentityCard(value: unknown, source: string): IdentityCard {
  const [major, minor] = formatOf(value);
  const [readsMajor, readsMinor] = CARD_FORMAT.split('.').map(Number);
  if (major !== readsMajor) {
    throw cardRefusal(source, `it is written in card format ${major}, and this version reads format ${readsMajor}`);
  }
  const read = minor > readsMinor! ? withKnownWordsOnly(value) : value;
  const refusal = judge.refusalOf(read, []);
  if (refusal) throw cardRefusal(source, `${namedPath(read, refusal.path)}: ${refusal.message.replace(/\.$/, '')}`);

  return read as IdentityCard;
}

function formatOf(value: unknown): [number, number] {
  const stated = (value as IdentityCard | undefined)?.['x-fougere-card'];
  const [major, minor] = (typeof stated === 'string' ? stated : CARD_FORMAT).split('.').map(Number);

  return [major ?? NaN, minor ?? 0];
}

function withKnownWordsOnly(value: unknown): unknown {
  const written = value as IdentityCard;

  return {
    ...kept(written, ['x-fougere-card', 'fronds']),
    fronds: eachOf(written.fronds, (one) => ({
      ...kept(one, ['name', 'entities', 'facades', 'facts']),
      facades: eachOf(one.facades, (served) => ({
        ...kept(served, ['name', 'ops']),
        ops: eachOf(served.ops, knownWordsOf),
      })),
    })),
  };
}

function knownWordsOf(written: CardOp): Partial<CardOp> {
  const { cardinality, errors, ...known } = kept(written, ['name', 'description', 'input', 'output', 'cardinality', 'errors', 'listens', 'params', 'kind']);
  const codes = new Set<string>(Object.values(ErrorCode));

  return {
    ...known,
    ...(Array.isArray(errors) && { errors: errors.filter((code) => codes.has(code)) }),
    ...(CARDINALITIES.includes(cardinality as never) && { cardinality }),
  };
}

function eachOf<T>(list: readonly T[] | undefined, read: (one: T) => unknown): unknown {
  return Array.isArray(list) ? list.map(read) : list;
}

function kept<T extends object>(written: T, keys: readonly string[]): Partial<T> {
  return Object.fromEntries(Object.entries(written ?? {}).filter(([key]) => keys.includes(key))) as Partial<T>;
}

function namedPath(read: unknown, path: readonly string[]): string {
  let walked: unknown = read;
  const named = path.map((segment) => {
    walked = (walked as Record<string, unknown> | undefined)?.[segment];
    const name = (walked as { name?: unknown } | undefined)?.name;

    return /^\d+$/.test(segment) && typeof name === 'string' ? `'${name}'` : segment;
  });

  return dotted(named);
}

function cardRefusal(source: string, what: string): FougereError {
  return new FougereError({
    code: ErrorCode.INTERNAL_ERROR,
    message:
      `${source} answered an invalid description of itself: ${what}. `
      + 'Check that this address serves a Fougere app of a compatible version.',
  });
}
