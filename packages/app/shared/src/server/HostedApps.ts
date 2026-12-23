import type { App } from '@fougere/core';
import type { FougereServerConfig } from './FougereServerConfig.js';
import { HostedApp } from './HostedApp.js';

/** The app a process serves now, and those it replaced, kept until the next one is ready. */
export class HostedApps {
  private replaced: HostedApp[] = [];

  constructor(public current: HostedApp = new HostedApp()) {}

  configure(options: FougereServerConfig): void {
    this.replaceBy(new HostedApp(options));
  }

  extend(options: Partial<FougereServerConfig>): void {
    this.replaceBy(this.current.with(options));
  }

  /** Boots the app again, then releases every one replaced; a refusal leaves them serving. */
  async reload(timeoutMs?: number): Promise<App> {
    this.replaceBy(this.current.with());
    const app = await this.current.booted();
    for (const replaced of this.replaced.splice(0)) await replaced.release(timeoutMs);

    return app;
  }

  private replaceBy(next: HostedApp): void {
    if (this.current.hasStarted()) this.replaced.push(this.current);
    this.current = next;
  }
}
