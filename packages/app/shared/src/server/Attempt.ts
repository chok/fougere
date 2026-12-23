/** Work done once however many ask for it, and done again after a refusal. */
export class Attempt<T> {
  private running?: Promise<T>;

  constructor(private readonly work: () => Promise<T>) {}

  get(): Promise<T> {
    this.running ??= this.work().catch((refusal: unknown) => {
      this.running = undefined;
      throw refusal;
    });

    return this.running;
  }

  hasStarted(): boolean {
    return this.running !== undefined;
  }
}
