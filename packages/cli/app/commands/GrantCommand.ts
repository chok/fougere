import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { generateKeyPair, issueGrant, projectRootOf } from '@fougere/core/node';
import type { App } from '@fougere/core';
import type { ui as createUi } from '../../src/ui.js';
import { ROOT_KEY, packed } from './grant-material.js';

type Ui = ReturnType<typeof createUi>;

/** Binds one frond's name to a fresh key signed by the root; the key is printed, never stored. */
export default class GrantCommand {
  constructor(_app: App, private ui: Ui) {}

  async run(raw: Record<string, unknown>) {
    const frond = raw.frond as string | undefined;
    if (!frond) throw new Error('Usage: fougere grant <frond>');

    const rootPrivateKey = await readFile(join(projectRootOf(process.cwd()), ROOT_KEY), 'utf8').catch((error: NodeJS.ErrnoException) => {
      if (error.code !== 'ENOENT') throw error;
      throw new Error(`No ${ROOT_KEY} — run \`fougere keys\` first.`);
    });

    const { privateKey, publicKey } = generateKeyPair();
    const grant = issueGrant(rootPrivateKey, frond, publicKey);

    this.ui.success(`granted — '${frond}' will be admitted by any receiver trusting this root`);
    this.ui.note(
      `FOUGERE_KEY=${packed(privateKey)}\nFOUGERE_GRANT=${grant}`,
      `Inject into '${frond}' at launch — secret, shown once`,
    );
  }
}
