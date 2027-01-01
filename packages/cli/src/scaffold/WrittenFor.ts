import { detect } from 'package-manager-detector/detect';
import { PackageManager } from './PackageManager.js';

/**
 * The package manager a project is written for, from the flag, the launcher, then the project around; `undefined` when nothing says.
 *
 * Documented: [the CLI](https://fougere.dev/reference/cli#which-package-manager).
 */
export async function writtenFor(
  named: string | undefined,
  cwd: string,
  agent = process.env.npm_config_user_agent,
): Promise<PackageManager | undefined> {
  if (named) {
    const name = PackageManager.names.find((candidate) => candidate === named);
    if (!name)
      throw new Error(
        `'${named}' is not a package manager Fougere writes for: ${PackageManager.names.join(', ')}.`,
      );

    return new PackageManager(name);
  }
  if (agent) return PackageManager.fromAgent(agent);

  const around = await detect({ cwd });

  return around
    ? PackageManager.fromAgent(`${around.name}/${around.version ?? ''}`)
    : undefined;
}
