import { createLocalRunner, FougereError, Invocation } from '@fougere/core';
import { SampleRows } from '../sample/SampleRows.js';
import type { EntityAddress } from '../door/EntityAddress.js';
import type { CheckOptions } from './CheckOptions.js';

/** What a test hands to be left out, saying why. */
export interface Skippable {
  skip(note: string): never;
}

/** The rows a check makes through `create`, a test it cannot make one for being skipped rather than failed. */
export class CreatedRows {
  private readonly samples: SampleRows;

  constructor(
    private readonly address: EntityAddress,
    private readonly options: CheckOptions = {},
  ) {
    this.samples = new SampleRows(address.entity, options.given, options);
  }

  get distinct(): ReadonlySet<string> {
    return this.samples.distinct;
  }

  /** A body `create` takes, its unique fields like no other's. */
  body(): Record<string, unknown> {
    return this.samples.next();
  }

  /** What `create` answers to `body`, whatever it is. */
  async create(context: Skippable, body = this.body()): Promise<unknown> {
    const { app, name, surface } = this.address;

    return this.orSkip(context, () =>
      createLocalRunner(app, surface)(
        { address: name, op: 'create' },
        { ...Invocation.empty, input: body },
      ),
    );
  }

  async row(context: Skippable): Promise<Record<string, unknown>> {
    const answer = await this.create(context);

    return typeof answer === 'object' && answer !== null
      ? (answer as Record<string, unknown>)
      : context.skip(`${this.address.name}.create answers no row`);
  }

  /** Runs a creation, and skips the test when it is declined for a reason only `given` can answer. */
  async orSkip<Answer>(
    context: Skippable,
    create: () => Promise<Answer>,
  ): Promise<Answer> {
    try {
      return await create();
    } catch (error) {
      if (!this.address.declines('create', error) && !this.isTaken(error)) throw error;

      return context.skip(
        `${this.address.name}.create declined a generated row (${error.code}): state it with given`,
      );
    }
  }

  /** `given` fixes a unique field, so a second row cannot be made. */
  private isTaken(error: unknown): error is FougereError {
    return (
      error instanceof FougereError &&
      error.code === 'CONFLICT' &&
      Object.keys(this.options.given ?? {}).some((name) => this.distinct.has(name))
    );
  }
}
