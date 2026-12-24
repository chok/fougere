/** The sending of a form, one at a time: a second click while the first is on its way sends nothing. */
export class Submission {
  private isRunning = false;

  async run<Answered>(send: () => Promise<Answered | null>): Promise<Answered | null> {
    if (this.isRunning) return null;

    this.isRunning = true;
    try {
      return await send();
    } finally {
      this.isRunning = false;
    }
  }
}
