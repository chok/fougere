import { Command } from '../../src/command/Command.js';
import { RootKey } from '../../src/RootKey.js';

/** Prints the public half of the root key as a line of an `.env`, once the key is created if there is none. */
export default class KeysCommand extends Command {
  async run(): Promise<void> {
    const { key, isNew } = await new RootKey(this.projectRoot()).publicKey();

    this.ui.line(`FOUGERE_ROOT_KEY=${key}`);
    this.ui.aside(`For every process that answers: public, safe in an image.`);
    this.ui.aside(
      isNew
        ? `The private half is in ${RootKey.FILE}, kept out of git.`
        : `Read from ${RootKey.FILE}: the grants issued so far stay good.`,
    );
    this.ui.aside('Next: fougere grant <frond>, for each frond that calls.');
  }
}
