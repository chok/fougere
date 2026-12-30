import type { Ordering } from './Graph.js';
import type { Node } from './Node.js';
import { StrictMap } from './StrictMap.js';

export class TopologicalSort<N, L> {
  private readonly dependenciesLeft = new StrictMap<N, number>();
  private readonly ordered: N[] = [];

  constructor(private readonly nodes: StrictMap<N, Node<N, L>>) {}

  run(): Ordering<N> {
    for (const [name, node] of this.nodes) {
      this.waitFor(name, node.targets().filter((target) => target !== name).length);
    }
    for (const name of this.ordered) this.release(name);

    return { ordered: this.ordered, blocked: [...this.nodes.keys()].filter((name) => this.dependenciesLeft.get(name) > 0) };
  }

  private waitFor(name: N, dependencies: number): void {
    this.dependenciesLeft.set(name, dependencies);
    if (dependencies === 0) this.ordered.push(name);
  }

  private release(name: N): void {
    for (const dependent of this.nodes.get(name).sources()) {
      if (dependent !== name) this.waitFor(dependent, this.dependenciesLeft.get(dependent) - 1);
    }
  }
}
