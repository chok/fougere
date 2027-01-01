/** Who sends: the process by its name, and which of those that bear it. */
export class Resource {
  private id?: string;

  constructor(readonly service: string) {}

  /** Drawn when it is first sent: a Worker refuses to draw one while its module loads. */
  get instance(): string {
    return (this.id ??= crypto.randomUUID());
  }
}
