import type { Nodes } from './Nodes.js';

/**
 * Follows the arrows to the end, and notes each node on the way back.
 * Ex: `comment → post → user` notes `user`, `post`, then `comment`.
 */
export class Traversal<N, L> {
  readonly order: N[] = [];
  /** The arrows that lead back to a node of the path, from the end of it. */
  private readonly backwards: { from: N; to: N }[] = [];
  /** The node each was reached from. */
  private readonly previous = new Map<N, N | undefined>();
  private readonly path = new Set<N>();

  constructor(nodes: Nodes<N, L>) {
    const stack: { name: N; from?: N }[] = [...nodes.keys()].map((name) => ({ name }));

    while (stack.length > 0) {
      const { name, from } = stack.at(-1)!;
      if (this.previous.has(name)) {
        if (this.path.delete(name)) this.order.push(name);
        stack.pop();
        continue;
      }

      this.previous.set(name, from);
      this.path.add(name);
      for (const target of nodes.get(name).targets()) {
        if (this.path.has(target)) this.backwards.push({ from: name, to: target });
        if (!this.previous.has(target)) stack.push({ name: target, from: name });
      }
    }
  }

  get cycles(): N[][] {
    const inCycle = new Set<N>();
    const cycles: N[][] = [];
    for (const { from, to } of this.backwards) {
      if (inCycle.has(to)) continue;

      const cycle = this.pathBetween(to, from);
      for (const name of cycle) inCycle.add(name);
      cycles.push([...cycle, to]);
    }

    return cycles;
  }

  private pathBetween(start: N, end: N): N[] {
    const path = [end];
    while (!Object.is(path.at(-1), start)) path.push(this.previous.get(path.at(-1)!)!);

    return path.reverse();
  }
}
