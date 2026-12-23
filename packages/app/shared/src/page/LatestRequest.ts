/**
 * The last request made for each subject, so an answer that arrives after a later request is dropped.
 * Ex: `const isLatest = latest.start('authorId')`, then `if (isLatest())` once the answer is there.
 */
export class LatestRequest {
  private readonly numbers = new Map<string, number>();

  start(subject = ''): () => boolean {
    const number = (this.numbers.get(subject) ?? 0) + 1;
    this.numbers.set(subject, number);

    return () => this.numbers.get(subject) === number;
  }
}
