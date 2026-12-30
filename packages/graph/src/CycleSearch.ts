import type { Node } from './Node.js';
import { StrictMap } from './StrictMap.js';

export class CycleSearch<N, L> {
  private readonly names: N[];
  private readonly groupOf = new Map<N, N>();

  constructor(private readonly nodes: StrictMap<N, Node<N, L>>) {
    this.names = [...nodes.keys()];
  }

  run(): N[][] {
    return this.groups()
      .filter((group) => group.length > 1 || group.some((name) => this.pointsToItself(name)))
      .map((group) => this.shortestLoop(group));
  }

  /**
   * The nodes that lead to each other, by [Kosaraju's algorithm](https://en.wikipedia.org/wiki/Kosaraju%27s_algorithm).
   * Ex: `user → team → user → badge` gives `[['user', 'team'], ['badge']]`.
   */
  private groups(): N[][] {
    for (const name of this.targetsFirst().reverse()) {
      if (!this.groupOf.has(name)) this.gather(name);
    }

    return [...Map.groupBy(this.names, (name) => this.groupOf.get(name)).values()];
  }

  private targetsFirst(): N[] {
    const visited = new Set<N>();
    const left: N[] = [];
    const steps = this.names.map((name) => ({ name, leaving: false }));

    for (let step = steps.pop(); step; step = steps.pop()) {
      const { name, leaving } = step;
      if (leaving) left.push(name);
      if (leaving || visited.has(name)) continue;

      visited.add(name);
      steps.push({ name, leaving: true });
      for (const target of this.nodes.get(name).targets()) steps.push({ name: target, leaving: false });
    }

    return left;
  }

  private gather(first: N): void {
    this.groupOf.set(first, first);
    const group = [first];

    for (const name of group) {
      for (const source of this.nodes.get(name).sources()) {
        if (this.groupOf.has(source)) continue;
        this.groupOf.set(source, first);
        group.push(source);
      }
    }
  }

  private shortestLoop(group: readonly N[]): N[] {
    const start = group[0]!;
    const inGroup = new Set(group);
    const cameFrom = new StrictMap<N, N>();
    const reached: N[] = [start];

    for (const name of reached) {
      for (const target of this.nodes.get(name).targets()) {
        if (target === start) return [...this.pathTo(name, cameFrom), start];
        if (!inGroup.has(target) || cameFrom.has(target)) continue;
        cameFrom.set(target, name);
        reached.push(target);
      }
    }

    throw new Error(`No path comes back to '${String(start)}'.`);
  }

  private pathTo(end: N, cameFrom: StrictMap<N, N>): N[] {
    const path = [end];
    for (const name of path) if (cameFrom.has(name)) path.push(cameFrom.get(name));

    return path.reverse();
  }

  private pointsToItself(name: N): boolean {
    return this.nodes.get(name).targets().includes(name);
  }
}
