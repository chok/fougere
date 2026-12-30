import type { Nodes } from './Nodes.js';
import { Step } from './Step.js';

/**
 * The nodes that lead to each other and back, by [Kosaraju's algorithm](https://en.wikipedia.org/wiki/Kosaraju%27s_algorithm).
 * Ex: `badge → user → team → user` gives `[['user', 'team'], ['badge']]`.
 */
export class StrongComponents<N, L> {
  constructor(private readonly nodes: Nodes<N, L>) {}

  ordered(): N[][] {
    const remaining = new Set(this.targetsFirst().reverse());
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
      .map((component) => this.shortestLoop(component))
      .filter((loop) => loop.length > 0);
  }

  private targetsFirst(): N[] {
    const seen = new Set<N>();
    const finished = new Set<N>();
    const stack = [...this.nodes.keys()].reverse();

    while (stack.length > 0) {
      const name = stack.at(-1)!;
      if (seen.has(name)) {
        finished.add(name);
        stack.pop();
        continue;
      }

      seen.add(name);
      for (const target of this.nodes.get(name).targets()) {
        if (!seen.has(target)) stack.push(target);
      }
    }

    return [...finished];
  }

  private shortestLoop(component: readonly N[]): N[] {
    const start = component[0]!;
    const unseen = new Set(component);
    const steps = [new Step<N>(start)];

    for (const step of steps) {
      for (const target of this.nodes.get(step.name).targets()) {
        if (target === start) return new Step(target, step).path();
        if (unseen.delete(target)) steps.push(new Step(target, step));
      }
    }

    return [];
  }
}
