import type { Nodes } from './Nodes.js';

/**
 * Follows the arrows to the end, and notes each node on the way back.
 * Ex: `comment → post → user` notes `user`, `post`, then `comment`.
 */
export class Traversal<N, L> {
  readonly order: N[] = [];
  readonly cycles: N[][] = [];
  private readonly visited = new Set<N>();
  private readonly path = new Set<N>();
  private readonly inCycle = new Set<N>();

  constructor(private readonly nodes: Nodes<N, L>) {}

  run(): this {
    const stack = [...this.nodes.keys()].reverse();

    while (stack.length > 0) {
      const name = stack.at(-1)!;
      if (this.visited.has(name)) {
        this.leave(name);
        stack.pop();
        continue;
      }

      this.enter(name);
      for (const target of this.nodes.get(name).targets()) {
        if (this.path.has(target)) this.addCycle(target);
        if (!this.visited.has(target)) stack.push(target);
      }
    }

    return this;
  }

  private enter(name: N): void {
    this.visited.add(name);
    this.path.add(name);
  }

  private leave(name: N): void {
    if (this.path.delete(name)) this.order.push(name);
  }

  private addCycle(start: N): void {
    if (this.inCycle.has(start)) return;

    const path = [...this.path];
    const cycle = path.slice(path.indexOf(start));
    for (const name of cycle) this.inCycle.add(name);
    this.cycles.push([...cycle, start]);
  }
}
