import type { Node } from './Node.js';
import { StrictMap } from './StrictMap.js';

export class StrongComponents<N, L> {
  private readonly names: N[];
  private readonly groupOf = new StrictMap<N, N>();
  private readonly starts: N[];
  private readonly groups: StrictMap<N, N[]>;

  constructor(private readonly nodes: StrictMap<N, Node<N, L>>) {
    this.names = [...nodes.keys()];
    this.starts = this.targetsFirst().reverse().filter((name) => this.gather(name));
    this.groups = new StrictMap(Map.groupBy(this.names, (name) => this.groupOf.get(name)));
  }

  ordered(): N[][] {
    return this.starts.toReversed().map((start) => this.groups.get(start));
  }

  cycles(): N[][] {
    return [...this.groups.values()].filter((group) => this.goesRound(group)).map((group) => this.shortestLoop(group));
  }

  private goesRound(group: readonly N[]): boolean {
    return group.length > 1 || group.some((name) => this.nodes.get(name).targets().includes(name));
  }

  private targetsFirst(): N[] {
    const visited = new Set<N>();
    const left: N[] = [];
    const steps = this.names.toReversed().map((name) => ({ name, leaving: false }));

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

  private gather(first: N): boolean {
    if (this.groupOf.has(first)) return false;
    this.groupOf.set(first, first);
    const group = [first];

    for (const name of group) {
      for (const source of this.nodes.get(name).sources()) {
        if (this.groupOf.has(source)) continue;
        this.groupOf.set(source, first);
        group.push(source);
      }
    }

    return true;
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
}
