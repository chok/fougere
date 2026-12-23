import { appendFile, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { generateKeyPair, issueGrant } from '@fougere/core/node';

/**
 * The key a split deployment's grants are signed by, in a file of the project.
 *
 * Documented: [secure](https://fougere.dev/docs/run/secure).
 */
export class RootKey {
  /** Never in `.fougere/`, whose content can be deleted: a new root recognizes no grant issued so far. */
  static readonly FILE = 'fougere.key';

  constructor(private readonly directory: string) {}

  /** Creates it, and answers its public half; an existing one is left as it is. */
  async create(): Promise<string> {
    const { privateKey, publicKey } = generateKeyPair();
    await writeFile(join(this.directory, RootKey.FILE), privateKey, { mode: 0o600, flag: 'wx' }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'EEXIST') throw error;
      throw new Error(`${RootKey.FILE} already exists. Another one would not recognize the grants issued so far: delete it only to start over.`);
    });
    await this.ignore();

    return this.inOneLine(publicKey);
  }

  /** A fresh key for a frond, and the grant that says whose it is. */
  async grant(frond: string): Promise<{ key: string; grant: string }> {
    const root = await readFile(join(this.directory, RootKey.FILE), 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      throw new Error(`No ${RootKey.FILE} — run \`fougere keys\` first.`);
    });
    const { privateKey, publicKey } = generateKeyPair();

    return { key: this.inOneLine(privateKey), grant: issueGrant(root, frond, publicKey) };
  }

  private async ignore(): Promise<void> {
    const path = join(this.directory, '.gitignore');
    const current = await readFile(path, 'utf8').catch(() => '');
    if (current.split('\n').some((line) => line.trim() === RootKey.FILE)) return;

    await appendFile(path, `${current === '' || current.endsWith('\n') ? '' : '\n'}${RootKey.FILE}\n`);
  }

  /** A variable that spans lines survives compose, systemd and CI poorly. */
  private inOneLine(pem: string): string {
    return Buffer.from(pem, 'utf8').toString('base64');
  }
}
