import type { Ordering } from './Graph.js';
import type { Node } from './Node.js';
import { PriorityQueue } from './PriorityQueue.js';

export class TopologicalSort<N, L> {
  private readonly names: N[];
  private readonly dependenciesLeft = new Map<N, number>();
  private readonly ready = new PriorityQueue();
  private readonly ordered: N[] = [];

  constructor(private readonly nodes: ReadonlyMap<N, Node<N, L>>) {
    this.names = [...nodes.keys()];
  }

  run(): Ordering<N> {
    for (const [name, node] of this.nodes) {
      this.waitFor(name, node.targets().filter((target) => target !== name).length);
    }
    while (this.ready.size > 0) this.place(this.names[this.ready.pop()]!);

    return { ordered: this.ordered, blocked: this.names.filter((name) => this.dependenciesLeft.get(name)! > 0) };
  }

  private waitFor(name: N, dependencies: number): void {
    this.dependenciesLeft.set(name, dependencies);
    if (dependencies === 0) this.ready.push(this.nodes.get(name)!.position);
  }

  private place(name: N): void {
    this.ordered.push(name);
    for (const dependent of this.nodes.get(name)!.sources()) {
      if (dependent !== name) this.waitFor(dependent, this.dependenciesLeft.get(dependent)! - 1);
    }
  }
}
