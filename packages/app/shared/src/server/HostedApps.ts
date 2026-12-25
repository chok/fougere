import type { App } from '@fougere/core';
import { Registry } from '@fougere/registry';
import type { FougereServerConfig } from './FougereServerConfig.js';
import { HostedApp } from './HostedApp.js';
import { Restarts } from './Restarts.js';

/** The app a process serves now, and those it replaced, kept until the next one is ready. */
export class HostedApps {
  private replaced: HostedApp[] = [];

  private restarts?: Restarts;

  constructor(public current: HostedApp = new HostedApp()) {}

  /** The app served now; in development, a change of its sources boots it again. */
  booted(): Promise<App> {
    const { project } = this.current;
    if (project && process.env.NODE_ENV === 'development') this.restarts ??= new Restarts(project, () => this.reload());

    return this.current.booted();
  }

  configure(options: FougereServerConfig): void {
    this.replaceBy(new HostedApp(options));
  }

  extend(options: Partial<FougereServerConfig>): void {
    this.replaceBy(this.current.with(options));
  }

  /** Boots the app again, then releases every one replaced; a refusal leaves them serving. */
  async reload(timeoutMs?: number): Promise<App> {
    this.replaceBy(this.current.with());
    const app = await Registry.reloading(() => this.current.booted());
    for (const replaced of this.replaced.splice(0)) await replaced.release(timeoutMs);

    return app;
  }

  /** Releases the app and every one it replaced; one that never started holds nothing. */
  async release(timeoutMs?: number): Promise<void> {
    await this.restarts?.stop();
    this.restarts = undefined;
    const started = [...this.replaced.splice(0), this.current].filter((app) => app.hasStarted());
    for (const app of started) await app.release(timeoutMs);
  }

  private replaceBy(next: HostedApp): void {
    if (this.current.hasStarted()) this.replaced.push(this.current);
    this.current = next;
  }
}
