/** The name a typing mistake was meant to be, among those that exist. */
export class ClosestName {
  private static readonly MISTAKES = 2;

  constructor(private readonly names: readonly string[]) {}

  /** Ex: `check` for `chek`; nothing when no name is near. */
  to(typed: string): string | undefined {
    const [closest] = this.names
      .map((name) => ({
        name,
        distance: this.distance(typed.toLowerCase(), name.toLowerCase()),
      }))
      .filter(
        ({ distance }) => distance <= Math.min(ClosestName.MISTAKES, typed.length - 1),
      )
      .sort((one, other) => one.distance - other.distance);

    return closest?.name;
  }

  /** The question a refusal ends with, empty when no name is near. */
  question(typed: string): string {
    const name = this.to(typed);

    return name ? ` Did you mean '${name}'?` : '';
  }

  /** How many letters to add, take out or change to go from one to the other. */
  private distance(from: string, to: string): number {
    let previous = Array.from({ length: to.length + 1 }, (_, index) => index);
    for (const [row, letter] of [...from].entries()) {
      const current = [row + 1];
      for (const [column, other] of [...to].entries()) {
        current.push(
          Math.min(
            previous[column + 1]! + 1,
            current[column]! + 1,
            previous[column]! + (letter === other ? 0 : 1),
          ),
        );
      }
      previous = current;
    }

    return previous.at(-1)!;
  }
}
