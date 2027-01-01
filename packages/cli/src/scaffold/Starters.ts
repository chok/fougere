import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CliPackage } from '../CliPackage.js';
import { Template } from './Template.js';

/** What a project can be made of: this package's fronds and pages, and the app each host ships. */
export class Starters {
  static readonly workspace = Starters.own('workspace');

  static readonly fronds = Starters.own('fronds').names();

  static readonly hosts: readonly string[] = [...CliPackage.hosts].sort();

  static frond(name: string): Template {
    return Starters.own('fronds', name);
  }

  /** A page using a frond, written for one host. */
  static example(frond: string, host: string): Template {
    return Starters.own('examples', frond, host);
  }

  /** What `@fougere/<host>` ships, from the package installed beside this one or from the registry. */
  static app(host: string): Template {
    if (!Starters.hosts.includes(host))
      throw new Error(
        `No host ships a starter for '${host}'. Served: ${Starters.hosts.join(', ')}.`,
      );

    const name = `@fougere/${host}`;
    const starter =
      [Starters.installed(name), Starters.downloaded(name)].find((template) =>
        template?.exists(),
      ) ?? Starters.download(name);
    if (!starter.exists())
      throw new Error(`${name}@${CliPackage.version} ships no starter.`);

    return starter;
  }

  private static own(...path: string[]): Template {
    return new Template(join(CliPackage.directory, 'templates', ...path));
  }

  private static installed(name: string): Template | undefined {
    try {
      const directory = CliPackage.up(
        dirname(fileURLToPath(import.meta.resolve(name))),
        'package.json',
      );

      return directory === undefined
        ? undefined
        : new Template(join(directory, 'template'));
    } catch {
      return undefined;
    }
  }

  private static downloaded(name: string): Template {
    return new Template(
      join(
        tmpdir(),
        'fougere-starter',
        `${name.replace('/', '-')}@${CliPackage.version}`,
        'package',
        'template',
      ),
    );
  }

  private static download(name: string): Template {
    const template = Starters.downloaded(name);
    const directory = join(template.directory, '../..');
    mkdirSync(directory, { recursive: true });
    try {
      const tarball = execFileSync(
        'npm',
        [
          'pack',
          `${name}@${CliPackage.version}`,
          '--pack-destination',
          directory,
          '--silent',
        ],
        { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
      ).trim();
      execFileSync(
        'tar',
        ['-xzf', join(directory, tarball), '-C', directory, 'package/template'],
        { stdio: 'ignore' },
      );
    } catch (cause) {
      throw new Error(
        `${name}@${CliPackage.version} could not be downloaded. Is the network up?`,
        { cause },
      );
    }

    return template;
  }
}
