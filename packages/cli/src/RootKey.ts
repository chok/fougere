import { createPublicKey } from 'node:crypto';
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

  /** Its public half, and whether it was created for the asking: an existing one is never replaced. */
  async publicKey(): Promise<{ key: string; isNew: boolean }> {
    const existing = await this.read();
    if (existing !== undefined)
      return {
        key: this.inOneLine(
          createPublicKey(existing).export({ type: 'spki', format: 'pem' }).toString(),
        ),
        isNew: false,
      };

    const { privateKey, publicKey } = generateKeyPair();
    await writeFile(join(this.directory, RootKey.FILE), privateKey, {
      mode: 0o600,
      flag: 'wx',
    });
    await this.ignore();

    return { key: this.inOneLine(publicKey), isNew: true };
  }

  /** A fresh key for a frond, and the grant that says whose it is. */
  async grant(frond: string): Promise<{ key: string; grant: string }> {
    const root = await this.read();
    if (root === undefined)
      throw new Error(`No ${RootKey.FILE} — run \`fougere keys\` first.`);

    const { privateKey, publicKey } = generateKeyPair();

    return { key: this.inOneLine(privateKey), grant: issueGrant(root, frond, publicKey) };
  }

  private read(): Promise<string | undefined> {
    return readFile(join(this.directory, RootKey.FILE), 'utf8').catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code !== 'ENOENT') throw error;

        return undefined;
      },
    );
  }

  private async ignore(): Promise<void> {
    const path = join(this.directory, '.gitignore');
    const current = await readFile(path, 'utf8').catch(() => '');
    if (current.split('\n').some((line) => line.trim() === RootKey.FILE)) return;

    await appendFile(
      path,
      `${current === '' || current.endsWith('\n') ? '' : '\n'}${RootKey.FILE}\n`,
    );
  }

  /** A variable that spans lines survives compose, systemd and CI poorly. */
  private inOneLine(pem: string): string {
    return Buffer.from(pem, 'utf8').toString('base64');
  }
}
