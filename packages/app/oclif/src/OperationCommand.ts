import {
  FougereError,
  kebabOf,
  type App,
  type Door,
  type DoorOutcome,
  type FrondDescriptor,
} from '@fougere/core';
import type { HandlerEntry, OperationContract } from '@fougere/core/descriptor';
import { Command } from '@oclif/core';
import { CommandShape } from './CommandShape.js';
import { positionalOf } from './positional.js';

type Parsed = Record<string, unknown>;

/**
 * One operation as an oclif command, named after its address.
 * Ex: `product:find-by-id`.
 */
export class OperationCommand {
  readonly id: string;

  private readonly shape: CommandShape;

  constructor(
    private readonly app: App,
    frond: FrondDescriptor,
    private readonly handler: HandlerEntry,
    private readonly operation: string,
    private readonly contract: OperationContract,
  ) {
    this.id = `${handler.address}:${kebabOf(operation)}`;
    this.shape = new CommandShape(
      contract,
      positionalOf(frond, handler.address, operation),
    );
  }

  /** As oclif lists the commands of a plugin. */
  get entry() {
    return {
      id: this.id,
      aliases: [] as string[],
      args: OperationCommand.named(this.shape.args),
      flags: OperationCommand.named(this.shape.flags),
      description: this.contract.description,
      hidden: false,
      pluginAlias: 'fougere',
      pluginName: 'fougere',
      pluginType: 'core',
      load: (): Promise<typeof Command> => Promise.resolve(this.command),
    };
  }

  private get command(): typeof Command {
    const { id, shape, contract } = this;
    const answer = (parsed: Parsed) => this.answer(parsed);

    return class extends Command {
      static override id = id;
      static override args = shape.args;
      static override flags = shape.flags;
      static override description = contract.description;
      static override enableJsonFlag = true;

      async run(): Promise<void> {
        const { args, flags } = await this.parse(this.ctor);
        const outcome = await answer({ ...args, ...flags });
        if ('refused' in outcome) this.refuse(outcome.refused);

        this.write(outcome.answered);
      }

      /** What the operation refused is said in its words; anything else is an accident, and keeps its stack. */
      private refuse(refusal: unknown): never {
        if (!(refusal instanceof FougereError) || this.jsonEnabled()) throw refusal;

        return this.error(refusal.message, { code: refusal.code, exit: 1 });
      }

      /** A text is written as it is, and as JSON when that is what was asked for. */
      private write(answered: unknown): void {
        if (answered === undefined) return;
        if (typeof answered !== 'string') return this.logJson(answered);
        if (this.jsonEnabled()) return this.logJson(JSON.stringify(answered));

        this.log(answered);
      }
    };
  }

  private answer(parsed: Parsed): Promise<DoorOutcome> {
    const facade = this.app.facadeFor(this.handler.address) as Record<
      string,
      (invocation: unknown) => Promise<unknown>
    >;
    const door: Door<Parsed, unknown, DoorOutcome> = {
      name: 'terminal',
      trusted: true,
      decode: async (typed) => this.shape.invocation(typed),
      run: (invocation) => facade[this.operation]!(invocation),
      encode: (outcome) => outcome,
    };

    return this.app.answer(door, parsed);
  }

  private static named<T extends Record<string, object>>(entries: T): T {
    return Object.fromEntries(
      Object.entries(entries).map(([name, entry]) => [name, { ...entry, name }]),
    ) as T;
  }
}
