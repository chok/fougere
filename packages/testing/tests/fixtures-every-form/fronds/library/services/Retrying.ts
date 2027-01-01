import Notifier from './Notifier.js';

export default class Retrying implements Partial<Notifier> {
  constructor(private inner: Notifier) {}

  async send(to: string): Promise<void> {
    return this.inner.send(to);
  }
}
