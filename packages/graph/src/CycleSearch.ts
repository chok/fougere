import type { Node } from './Node.js';

export class CycleSearch<N, L> {
  constructor(private readonly nodes: ReadonlyMap<N, Node<N, L>>) {}

  run(): N[][] {
    return this.groups()
      .filter((group) => group.length > 1 || this.targets(group[0]!).includes(group[0]!))
      .map((group) => this.shortestLoop(group));
  }

  private groups(): N[][] {
    const firstOf = new Map<N, N>();
    for (const first of this.deepestFirst().reverse()) {
      if (firstOf.has(first)) continue;

      firstOf.set(first, first);
      const group = [first];
      for (const name of group) {
        for (const source of this.sources(name)) {
          if (firstOf.has(source)) continue;
          firstOf.set(source, first);
          group.push(source);
        }
      }
    }

    return [...Map.groupBy(this.nodes.keys(), (name) => firstOf.get(name)).values()];
  }

  private deepestFirst(): N[] {
    const visited = new Set<N>();
    const finished: N[] = [];
    const path: { name: N; targets: Iterator<N> }[] = [];
    const visit = (name: N) => {
      if (visited.has(name)) return;
      visited.add(name);
      path.push({ name, targets: this.targets(name).values() });
    };

    for (const start of this.nodes.keys()) {
      visit(start);
      while (path.length > 0) {
        const { name, targets } = path.at(-1)!;
        const target = targets.next();
        if (!target.done) visit(target.value);
        else {
          finished.push(name);
          path.pop();
        }
      }
    }

    return finished;
  }

  private shortestLoop(group: readonly N[]): N[] {
    const start = group[0]!;
    const inGroup = new Set(group);
    const previous = new Map<N, N>();
    const reached: N[] = [start];

    for (const name of reached) {
      for (const target of this.targets(name)) {
        if (target === start) return [...this.pathTo(name, previous), start];
        if (!inGroup.has(target) || previous.has(target)) continue;
        previous.set(target, name);
        reached.push(target);
      }
    }

    throw new Error(`No path comes back to '${String(start)}'.`);
  }

  private pathTo(end: N, previous: ReadonlyMap<N, N>): N[] {
    const path = [end];
    for (const name of path) if (previous.has(name)) path.push(previous.get(name)!);

    return path.reverse();
  }

  private targets(name: N): N[] {
    return this.nodes.get(name)!.targets();
  }

  private sources(name: N): N[] {
    return this.nodes.get(name)!.sources();
  }
}
