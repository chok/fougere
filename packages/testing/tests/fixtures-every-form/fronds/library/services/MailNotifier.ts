import { Logger, BadRequestError } from '@fougere/core';
import Notifier from './Notifier.js';

export default class MailNotifier extends Notifier {
  constructor(private logger: Logger) {
    super();
  }

  async send(to: string): Promise<void> {
    if (!to) throw new BadRequestError('nobody to write to');
    this.logger.info(to);
  }
}
