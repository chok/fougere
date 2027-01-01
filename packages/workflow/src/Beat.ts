import type { Container } from '@fougere/container';
import { Call, FougereError, RouteAddress, type App, type Logger } from '@fougere/core';
import type Later from './Later.js';
import type LaterRepository from './LaterRepository.js';

/** What a process does again and again: finishes the releases another left, and makes the calls whose hour has come. */
export class Beat {
  private static readonly SWEEP = new Call(
    new RouteAddress({ address: 'run', operation: 'sweep' }),
  );

  private readonly later: LaterRepository;

  private readonly log: Logger;

  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly app: App) {
    this.later = app.container
      .resolve<Container>('frond:workflow')
      .resolve<LaterRepository>('LaterRepository');
    this.log = app.container.resolve<Logger>('Logger').child('workflow');
  }

  start(everyMs: number): void {
    this.timer = setInterval(() => {
      void this.once();
    }, everyMs);
    this.timer.unref?.();
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private async once(): Promise<void> {
    await this.trying('the releases left open', () => this.finishReleases());
    await this.trying('the calls whose hour has come', async () => {
      for (const row of await this.later.due()) await this.make(row);
    });
  }

  private async finishReleases(): Promise<void> {
    const { failed } = (await this.app.dispatch(Beat.SWEEP)) as { failed: string[] };
    if (failed.length > 0)
      this.log.warn(
        `${failed.join(', ')} could not be released; tried again at the next beat.`,
      );
  }

  /** A call that fails is kept, and made again once nobody holds it any more. */
  private async make(row: Later): Promise<void> {
    if ((await this.later.take(row.id)) === 'busy') return;

    await this.trying(
      `${row.address}.${row.operation}, kept since its hour`,
      async () => {
        await this.app.dispatch(this.later.callOf(row));
        await this.later.done(row.id);
      },
    );
  }

  /** Says what failed, and goes on: nobody else waits for it. */
  private async trying(what: string, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      this.log.error(`${what}, failed`, FougereError.from(error));
    }
  }
}
