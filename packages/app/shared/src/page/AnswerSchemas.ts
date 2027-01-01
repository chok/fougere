import type { OperationsMap } from '@fougere/core';
import {
  FougereError,
  IdentityCardReader,
  ServiceUnavailableError,
  type FrondCall,
} from '@fougere/core/contract';
import { Card } from '@fougere/schema';

/** What each operation of one app answers, read once off its card. */
export class AnswerSchemas {
  private static readonly byEndpoint = new Map<string, AnswerSchemas>();

  private contracts?: Promise<OperationsMap>;

  private constructor(private readonly endpoint: string) {}

  static at(endpoint: string): AnswerSchemas {
    const schemas = AnswerSchemas.byEndpoint.get(endpoint) ?? new AnswerSchemas(endpoint);
    AnswerSchemas.byEndpoint.set(endpoint, schemas);

    return schemas;
  }

  /** Reads a card that went past, which spares asking for it. */
  learn(card: unknown): void {
    const contracts = this.contractsIn(card);
    if (contracts) this.contracts = Promise.resolve(contracts);
  }

  /** The contract of the operation called; `discover` asks for the card the first time, and again after an app out of reach. */
  async contractOf(
    { address, op }: FrondCall,
    discover: () => Promise<unknown>,
  ): Promise<ReturnType<OperationsMap['get']>> {
    this.contracts ??= this.ask(discover);

    return (await this.contracts).get(`${address}.${op}`);
  }

  private async ask(discover: () => Promise<unknown>): Promise<OperationsMap> {
    try {
      return this.contractsIn(await discover()) ?? new Map();
    } catch (failure) {
      const isAnswer =
        failure instanceof FougereError && !(failure instanceof ServiceUnavailableError);
      if (!isAnswer) this.contracts = undefined;

      return new Map();
    }
  }

  private contractsIn(card: unknown): OperationsMap | undefined {
    try {
      const { fronds } = IdentityCardReader.read(card, `The app at ${this.endpoint}`);

      return new Map(
        fronds.flatMap(({ facades }) =>
          facades.flatMap(({ name, ops }) =>
            ops.flatMap(({ name: op, output, cardinality }) =>
              output
                ? [
                    [
                      `${name}.${op}`,
                      { output: Card.fromDescriptor(output).toSchema(), cardinality },
                    ] as const,
                  ]
                : [],
            ),
          ),
        ),
      );
    } catch {
      return undefined;
    }
  }
}
