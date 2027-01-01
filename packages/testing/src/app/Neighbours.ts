import {
  RPC_ADDRESS,
  type CardOp,
  type IdentityCard,
  type Transport,
} from '@fougere/core';
import { Card, type SchemaDescriptor } from '@fougere/schema';
import { Sample } from '../sample/Sample.js';
import type { Surroundings } from './Surroundings.js';

/** What a test fixes for an operation of a frond it does not mount, keyed `address.op`. */
export type Answers = Readonly<Record<string, unknown>>;

/** The fronds a test does not mount, each answering from its card. */
export class Neighbours implements Surroundings {
  private static readonly SCHEME = 'neighbour://';

  private static readonly ROWS = 3;

  /** What a process holding no row answers to another about its rows. */
  private static readonly NO_ROWS: Readonly<Record<string, unknown>> = {
    holds: { missing: [] },
    dependents: [],
    refuses: { leaving: [] },
    forget: { forgotten: true },
    release: { released: true },
  };

  readonly remotes: Readonly<Record<string, string>>;

  constructor(
    readonly mounted: readonly string[],
    names: readonly string[],
    private readonly card: () => Promise<IdentityCard>,
    private readonly answers: Answers,
  ) {
    this.remotes = Object.fromEntries(
      names.map((name) => [name, `${Neighbours.SCHEME}${name}`]),
    );
  }

  transport(url: string): Transport {
    const name = url.slice(Neighbours.SCHEME.length);

    return async ({ address, op }) => {
      const frond = (await this.card()).fronds.find(
        (candidate) => candidate.name === name,
      );
      if (address === RPC_ADDRESS)
        return op === 'discover'
          ? { fronds: frond ? [frond] : [] }
          : Neighbours.NO_ROWS[op];

      const key = `${address}.${op}`;
      if (Object.hasOwn(this.answers, key)) return this.answers[key];

      const operation = frond?.facades
        .find((facade) => facade.name === address)
        ?.ops.find((candidate) => candidate.name === op);
      if (!operation?.output || operation.cardinality === 'none') {
        throw new Error(
          `[neighbour] '${key}' answers a value its card does not describe. Give it: testApp({ stub: { '${key}': … } }), null if it answers nothing.`,
        );
      }

      return Neighbours.generated(operation.output, operation.cardinality);
    };
  }

  private static generated(
    output: SchemaDescriptor,
    cardinality: CardOp['cardinality'],
  ): unknown {
    const entity = Card.fromDescriptor(output).toSchema();
    const rows = Array.from({ length: Neighbours.ROWS }, (_, nth) =>
      new Sample(entity, { seed: nth + 1 }).output(),
    );

    switch (cardinality) {
      case 'page':
        return { items: rows, hasMore: false };
      case 'many':
        return rows;
      default:
        return rows[0];
    }
  }
}
