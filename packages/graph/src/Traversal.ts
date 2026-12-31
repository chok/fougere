import type { Nodes } from './Nodes.js';

/**
 * Follows the arrows to the end, and notes each node on the way back.
 * Ex: `comment → post → user` notes `user`, `post`, then `comment`.
 */
export class Traversal<N, L> {
  readonly order: N[] = [];
  readonly cycles: N[][] = [];
  private readonly visited = new Set<N>();
  private readonly path: N[] = [];
  private readonly positions = new Map<N, number>();
  private readonly inCycle = new Set<N>();

  constructor(nodes: Nodes<N, L>) {
    const stack = [...nodes.keys()];

    while (stack.length > 0) {
      const name = stack.at(-1)!;
      if (this.visited.has(name)) {
        this.leave(name);
        stack.pop();
        continue;
      }

      this.enter(name);
      for (const target of nodes.get(name).targets()) {
        if (this.positions.has(target)) this.addCycle(target);
        if (!this.visited.has(target)) stack.push(target);
      }
    }
  }

  private enter(name: N): void {
    this.visited.add(name);
    this.positions.set(name, this.path.length);
    this.path.push(name);
  }

  private leave(name: N): void {
    if (!this.positions.delete(name)) return;

    this.path.pop();
    this.order.push(name);
  }

  private addCycle(start: N): void {
    if (this.inCycle.has(start)) return;

    const cycle = this.path.slice(this.positions.get(start));
    for (const name of cycle) this.inCycle.add(name);
    this.cycles.push([...cycle, start]);
  }
}
