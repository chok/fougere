import type { Nodes } from './Nodes.js';

/**
 * The nodes that lead to each other and back, by [Kosaraju's algorithm](https://en.wikipedia.org/wiki/Kosaraju%27s_algorithm).
 * Ex: `badge → user → team → user` gives `[['user', 'team'], ['badge']]`.
 */
export class StrongComponents<N, L> {
  constructor(private readonly nodes: Nodes<N, L>) {}

  ordered(): N[][] {
    const remaining = new Set(this.postorder().reverse());
    const components: N[][] = [];

    for (const name of remaining) {
      const component = this.nodes.walk(name, (node) => node.sources().filter((source) => remaining.has(source)));
      for (const member of component) remaining.delete(member);
      components.push(component);
    }

    return components.reverse();
  }

  cycles(): N[][] {
    return this.ordered()
      .map((component) => this.cycleIn(component))
      .filter((cycle) => cycle.length > 0);
  }

  private postorder(): N[] {
    const visited = new Set<N>();
    const finished = new Set<N>();
    const stack = [...this.nodes.keys()].reverse();

    while (stack.length > 0) {
      const name = stack.at(-1)!;
      if (visited.has(name)) {
        finished.add(name);
        stack.pop();
        continue;
      }

      visited.add(name);
      for (const target of this.nodes.get(name).targets()) {
        if (!visited.has(target)) stack.push(target);
      }
    }

    return [...finished];
  }

  private cycleIn(component: readonly N[]): N[] {
    const members = new Set(component);
    const path = new Set<N>();
    let name = component[0];

    while (name !== undefined && !path.has(name)) {
      path.add(name);
      name = this.nodes.get(name).targets().find((target) => members.has(target));
    }
    if (name === undefined) return [];

    const names = [...path];

    return [...names.slice(names.indexOf(name)), name];
  }
}
