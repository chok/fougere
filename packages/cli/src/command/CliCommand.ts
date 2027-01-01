import { kebabOf, RouteAddress, type App } from '@fougere/core';
import type {
  EntityEntry,
  FrondDescriptor,
  HandlerEntry,
} from '@fougere/core/descriptor';
import type {} from '@fougere/oclif/positional';
import { CommandArguments } from './CommandArguments.js';

/** One command of the terminal: an entity whose handler answers `execute`. */
export class CliCommand {
  readonly name: string;

  readonly description: string;

  readonly arguments: CommandArguments;

  private constructor(
    readonly entity: EntityEntry,
    handler: HandlerEntry,
    positional?: readonly string[],
  ) {
    this.name = kebabOf(entity.name);
    this.description = handler.operations.get('execute')?.description ?? '';
    this.arguments = new CommandArguments(entity.entityClass.getFields(), positional);
  }

  static in(app: App): CliCommand[] {
    return app.fronds.flatMap((frond) =>
      frond.entities.flatMap((entity) => {
        const handler = frond.handlers.find(({ address }) => address === entity.name);
        if (!handler || typeof app.facadeFor(entity.name)?.execute !== 'function')
          return [];

        return [new CliCommand(entity, handler, CliCommand.positionalOf(frond, handler))];
      }),
    );
  }

  /** The parameters `frond.config.ts` gives by position; absent, the first required text is. */
  private static positionalOf(
    frond: FrondDescriptor,
    { address }: HandlerEntry,
  ): readonly string[] | undefined {
    return frond.operationsOverrides?.[
      new RouteAddress({ address, operation: 'execute' }).toString()
    ]?.terminal?.positional;
  }
}
