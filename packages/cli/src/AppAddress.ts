import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Where the app of a project answers on this machine, for the commands that call it. */
export class AppAddress {
  /** What Nuxt, Next and the others listen on, and what `fougere dev` does. */
  private static readonly HOST = 3000;

  static readonly FRONDS = 4100;

  /** `FOUGERE_URL` when it is set; an app under `apps/` is its host's to serve. */
  static url(
    root: string,
    { FOUGERE_URL: url, PORT: port }: NodeJS.ProcessEnv = process.env,
  ): string {
    if (url) return url.replace(/\/$/, '');
    const apps = join(root, 'apps');
    const hasApp =
      existsSync(apps) &&
      readdirSync(apps, { withFileTypes: true }).some((entry) => entry.isDirectory());

    return `http://127.0.0.1:${port || (hasApp ? AppAddress.HOST : AppAddress.FRONDS)}`;
  }
}
