import { Command } from '../../src/command/Command.js';
import { RootKey } from '../../src/RootKey.js';

/** Creates the root key: its private half is written, its public one printed as a line of an `.env`. */
export default class KeysCommand extends Command {
  async run(): Promise<void> {
    const publicKey = await new RootKey(this.projectRoot()).create();

    this.ui.line(`FOUGERE_ROOT_KEY=${publicKey}`);
    this.ui.aside(`For every process that answers: public, safe in an image. The private half is in ${RootKey.FILE}, kept out of git.`);
    this.ui.aside('Next: fougere grant <frond>, for each frond that calls.');
  }
}
