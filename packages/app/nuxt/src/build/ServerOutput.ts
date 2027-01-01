import type { FougereConfig } from '@fougere/core';

/** What the server Nuxt starts apart is told of the terminal it writes to. */
export class ServerOutput {
  constructor(private readonly environment: NodeJS.ProcessEnv = process.env) {}

  configure({ logLevel }: Pick<FougereConfig, 'logLevel'>): void {
    if (process.stdout?.isTTY && !this.environment.NO_COLOR)
      this.environment.FORCE_COLOR ??= '1';
    if ((this.environment.FOUGERE_LOG_LEVEL ?? logLevel) === 'debug')
      this.environment.CONSOLA_LEVEL ??= '4';
  }
}
