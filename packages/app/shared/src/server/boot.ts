/** The app of this process, as a host configures it and reaches it. */
import type { App, AuthRuntime, FougereConfig } from '@fougere/core';
import { authOf } from './auth.js';
import type { FougereServerConfig } from './FougereServerConfig.js';
import { HostedApps } from './HostedApps.js';

export type { FougereServerConfig };

const apps = new HostedApps();

/** Overrides the data layer `sources:` would give. */
export function configureFougere(config: FougereServerConfig): void {
  apps.configure(config);
}

/** Add to what is already stated, instead of replacing it. */
export function extendFougere(config: Partial<FougereServerConfig>): void {
  apps.extend(config);
}

/** What `fougere.config.ts` says, read once and without booting. */
export function useFougereConfig(): Promise<FougereConfig> {
  return apps.current.configured();
}

/** The booted app: boots on first call and keeps it; a refusal is not kept. */
export function useFougereApp(): Promise<App> {
  return apps.booted();
}

/** Boots the app again and releases the previous one once its calls are done. */
export function reloadFougere(timeoutMs?: number): Promise<App> {
  return apps.reload(timeoutMs);
}

/** Releases what the app holds once its calls are done, when the server closes. */
export function releaseFougere(timeoutMs?: number): Promise<void> {
  return apps.release(timeoutMs);
}

/** Get the auth runtime resolved at boot. Throws when no process-local frond brought one. */
export async function useFougereAuth(): Promise<AuthRuntime> {
  const auth = authOf(await useFougereApp());
  if (!auth)
    throw new Error(
      'Auth not configured — declare `fronds: { auth: betterAuth({ … }) }` in fougere.config.ts.',
    );

  return auth;
}
