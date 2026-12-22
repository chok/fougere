import { RPC_ADDRESS, type CardOp, type IdentityCard, type Transport } from '@fougere/core';
import { Card, type SchemaDescriptor } from '@fougere/schema';
import { sampleOutput } from '../sample.js';

/** What a test fixes for an operation of a frond it does not mount, keyed `address.op`. */
export type Answers = Readonly<Record<string, unknown>>;

/** Where a frond the test does not mount is placed, and the transport answering for it from its card. */
export class Neighbours {
  static readonly scheme = 'neighbour://';
  static readonly rows = 3;
  static readonly holdingNoRows: Readonly<Record<string, unknown>> = {
    holds: { missing: [] },
    dependents: [],
    refuses: { leaving: [] },
    forget: { forgotten: true },
    release: { released: true },
  };

  constructor(private card: () => Promise<IdentityCard>, private answers: Answers) {}

  /** The url a frond the test does not mount answers at. */
  static urlOf(frond: string): string {
    return `${Neighbours.scheme}${frond}`;
  }

  /** The transport a remote facade reaches a neighbour through. */
  transport(url: string): Transport {
    const frondName = url.slice(Neighbours.scheme.length);

    return async (call) => {
      const frond = (await this.card()).fronds.find((one) => one.name === frondName);
      if (call.address === RPC_ADDRESS && call.op === 'discover') return { fronds: frond ? [frond] : [] };
      if (call.address === RPC_ADDRESS) return Neighbours.holdingNoRows[call.op];

      const key = `${call.address}.${call.op}`;
      if (key in this.answers) return this.answers[key];

      const operation = frond?.facades.find((facade) => facade.name === call.address)?.ops.find((op) => op.name === call.op);
      if (!operation?.output) {
        throw new Error(`[neighbour] '${key}' answers a value its card does not describe. Give it: testApp({ stub: { '${key}': … } }).`);
      }

      return Neighbours.sampled(operation.output, operation.cardinality);
    };
  }

  private static sampled(output: SchemaDescriptor, cardinality: CardOp['cardinality']): unknown {
    const entity = Card.fromDescriptor(output).toSchema();
    const rows = Array.from({ length: Neighbours.rows }, (_, nth) => sampleOutput(entity, { seed: nth + 1 }));

    return cardinality === 'many' || cardinality === 'page' ? rows : rows[0];
  }
}
